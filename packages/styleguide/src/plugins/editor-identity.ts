// One copy of each CodeMirror and Lezer package for the whole host build
// (issue #963).
//
// These packages recognize each other's objects by module identity, so a second
// installed copy breaks highlighting and extensions in the Code panel. A
// retained lockfile can keep such a split through any number of upgrades. When
// the Code panel would load one, every import is aliased to a single copy.

import { readFileSync, realpathSync } from "node:fs";
import { findPackageJSON } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { ZfbSetupContext } from "@takazudo/zfb/plugins";
import { toForwardSlash } from "../host-paths.js";
import { parseRange } from "./version-range.js";

/** The packages that work only when every importer shares one copy. */
export const EDITOR_IDENTITY_PACKAGES = [
  "@lezer/common",
  "@lezer/highlight",
  "@codemirror/state",
  "@codemirror/view",
  "@codemirror/language",
] as const;

interface Manifest {
  name?: string;
  version?: string;
  main?: string;
  module?: string;
  exports?: unknown;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

/** One installed folder. Two folders with the same version are still two copies. */
interface Copy {
  folder: string;
  version: string;
  manifest: Manifest;
}

/** A version range that a package declares, and the copy that is installed for it. */
interface Requirement {
  by: string;
  range: string;
  copy: Copy;
}

interface Installed {
  copies: Set<Copy>;
  /** The copy that the host project itself resolves. */
  hostCopy?: Copy;
  requirements: Requirement[];
}

/** A manifest that is missing or malformed declares nothing. */
function readManifest(path: string): Manifest {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as Manifest;
  } catch {
    return {};
  }
}

/** Real path of the manifest that `name` resolves to from the package at `from`. */
function findManifest(name: string, from: string): string | undefined {
  try {
    const found = findPackageJSON(name, pathToFileURL(from));
    return found === undefined ? undefined : realpathSync(found);
  } catch {
    return undefined; // Not installed, which is normal for an optional peer.
  }
}

/** Walks from the Code panel's editor, the engine and the host through every dependency that `follows` accepts. */
function readInstalled(
  projectRoot: string,
  packageRoot: string,
  follows: (name: string) => boolean,
): Map<string, Installed> {
  const installed = new Map<string, Installed>(
    EDITOR_IDENTITY_PACKAGES.map((name) => [name, { copies: new Set<Copy>(), requirements: [] }]),
  );
  const host = join(projectRoot, "package.json");
  const engine = join(packageRoot, "package.json");
  const editor = findManifest("@takazudo/zudo-editor", engine);
  if (editor === undefined) return installed;

  const read = new Map<string, Copy>();
  const load = (path: string): Copy => {
    const known = read.get(path);
    if (known) return known;
    const manifest = readManifest(path);
    const copy: Copy = { folder: dirname(path), version: manifest.version ?? "unknown", manifest };
    read.set(path, copy);

    // Workspace packages often have no version.
    const by = path === host ? "your package.json" : [manifest.name, manifest.version].filter(Boolean).join("@");
    const groups = [manifest.dependencies, manifest.optionalDependencies, manifest.peerDependencies];
    // A static site can bundle its devDependencies too.
    if (path === host) groups.push(manifest.devDependencies);
    for (const [name, range] of groups.flatMap((declared) => Object.entries(declared ?? {}))) {
      const found = follows(name) ? findManifest(name, path) : undefined;
      if (found === undefined) continue;
      const copy = load(found);
      const entry = installed.get(name);
      entry?.copies.add(copy);
      entry?.requirements.push({ by, range, copy });
    }
    return copy;
  };
  load(editor);
  load(engine);
  load(host);

  // The host can also import a copy that it does not declare.
  for (const [name, entry] of installed) {
    const path = findManifest(name, host);
    if (path === undefined) continue;
    entry.hostCopy = load(path);
    entry.copies.add(entry.hostCopy);
  }
  return installed;
}

/** ES module entry of the package. `require.resolve` would name its CommonJS file, one more module instance. */
function moduleEntry({ folder, manifest }: Copy): string {
  const { exports, module, main = "index.js" } = manifest;
  let target = exports;
  while (typeof target === "object" && target !== null) {
    const conditions = target as Record<string, unknown>;
    target = conditions["."] ?? conditions.import ?? conditions.default;
  }
  return toForwardSlash(join(folder, typeof target === "string" ? target : (module ?? main)));
}

function accepts({ range, copy }: Requirement, candidate: Copy): boolean {
  // The range behind `catalog:` is in pnpm-workspace.yaml, which is not read
  // here. It counts as a caret range on the version that is installed for it.
  const test = parseRange(range.startsWith("catalog:") ? `^${copy.version}` : range);
  return test?.(candidate.version) ?? candidate === copy;
}

/** Points every import of a duplicated editor package at one installed copy. */
export function shareEditorPackages(ctx: ZfbSetupContext, packageRoot: string): void {
  // `zfb preview` serves finished files, so aliases have no effect there.
  if (ctx.command === "preview") return;

  const isEditorPackage = (name: string): boolean => /^@(?:codemirror|lezer)\//u.test(name);
  const codePanel = readInstalled(ctx.projectRoot, packageRoot, isEditorPackage);
  if ([...codePanel.values()].every(({ copies }) => copies.size < 2)) return;

  // An alias reaches every import in the build, so from here on the host's
  // other packages count as well.
  const wholeHost = readInstalled(ctx.projectRoot, packageRoot, () => true);
  const aliases: Array<{ name: string; entry: string; message: string }> = [];
  const conflicts: string[] = [];
  for (const [name, { copies: found, hostCopy, requirements }] of wholeHost) {
    if (found.size < 2) continue;
    const newestFirst = [...found].sort((a, b) => b.version.localeCompare(a.version, "en", { numeric: true }));
    const versions = [...new Set(newestFirst.map(({ version }) => version))].reverse();
    const summary = `${name} is installed ${found.size} times (${versions.join(", ")})`;

    // A range that its own installed copy breaks was overruled at install time.
    // It cannot rule a copy out, but the copy that breaks the fewest ranges wins.
    // After that, the host's own copy comes before the newest.
    const binding = requirements.filter((requirement) => accepts(requirement, requirement.copy));
    const broken = (copy: Copy): number => requirements.filter((requirement) => !accepts(requirement, copy)).length;
    const [chosen] = newestFirst
      .filter((copy) => binding.every((requirement) => accepts(requirement, copy)))
      .sort((a, b) => broken(a) - broken(b) || Number(b === hostCopy) - Number(a === hostCopy));
    if (chosen) {
      aliases.push({
        name,
        entry: moduleEntry(chosen),
        message: `${summary}. This build uses ${chosen.version} for every import. Run \`pnpm dedupe\` (or \`npm dedupe\`) to keep one copy.`,
      });
      continue;
    }
    const objections = binding
      .filter((requirement) => !newestFirst.every((copy) => accepts(requirement, copy)))
      .map(({ by, range }) => `${by} asks for ${range}`);
    conflicts.push(
      `${summary}, and no copy satisfies every version range: ${[...new Set(objections)].join("; ")}. ` +
        "The Code panel can lose highlighting or stop working. " +
        "Run `pnpm dedupe` (or `npm dedupe`), or align these versions.",
    );
  }

  // These packages build on each other. Sharing one while another stays split
  // would mix copies that belong together, so one conflict stops all of it.
  if (conflicts.length > 0) {
    for (const message of conflicts) ctx.logger.warn(message);
    return;
  }
  for (const { name, entry, message } of aliases) {
    ctx.addAlias(name, entry);
    ctx.logger.info(message);
  }
}
