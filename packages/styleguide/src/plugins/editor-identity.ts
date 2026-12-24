// One copy of each CodeMirror and Lezer package for the whole host build
// (issue #963).
//
// These packages recognize each other's objects by module identity, so a second
// installed copy breaks highlighting and extensions in the Code panel. A
// retained lockfile can keep such a split through any number of upgrades. When
// the installed packages contain one, every import is aliased to a single copy.

import { existsSync, readFileSync, realpathSync } from "node:fs";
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
  peerDependencies?: Record<string, string>;
}

/** A version range declared on a package, and the copy that is installed for it. */
interface Requirement {
  by: string;
  range: string;
  copy: string;
}

interface Installed {
  /** Real manifest paths. Two folders with the same version are still two copies. */
  copies: Set<string>;
  /** The member of `copies` that the host project itself resolves. */
  hostCopy?: string;
  requirements: Requirement[];
}

function readManifest(path: string): Manifest {
  return JSON.parse(readFileSync(path, "utf8")) as Manifest;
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

/** Finds the copies that the Code panel's editor, the engine and the host import. */
function readInstalled(projectRoot: string, packageRoot: string): Map<string, Installed> {
  const installed = new Map<string, Installed>(
    EDITOR_IDENTITY_PACKAGES.map((name) => [name, { copies: new Set<string>(), requirements: [] }]),
  );
  const engine = join(packageRoot, "package.json");
  const editor = findManifest("@takazudo/zudo-editor", engine);
  if (editor === undefined) return installed;

  const visited = new Set<string>();
  const visit = (path: string): void => {
    if (visited.has(path)) return;
    visited.add(path);
    const manifest = readManifest(path);
    for (const ranges of [manifest.dependencies, manifest.peerDependencies]) {
      for (const [name, range] of Object.entries(ranges ?? {})) {
        if (/^@(?:codemirror|lezer)\//u.test(name)) follow(name, path, `${manifest.name}@${manifest.version}`, range);
      }
    }
  };
  const follow = (name: string, from: string, by: string, range?: string): string | undefined => {
    const copy = findManifest(name, from);
    if (copy === undefined) return undefined;
    const entry = installed.get(name);
    entry?.copies.add(copy);
    if (range !== undefined) entry?.requirements.push({ by, range, copy });
    visit(copy);
    return copy;
  };
  visit(editor);
  visit(engine);

  const host = join(projectRoot, "package.json");
  const { dependencies, devDependencies }: Manifest = existsSync(host) ? readManifest(host) : {};
  for (const [name, entry] of installed) {
    entry.hostCopy = follow(name, host, "your package.json", dependencies?.[name] ?? devDependencies?.[name]);
  }
  return installed;
}

/** ES module entry of the package. `require.resolve` would name its CommonJS file, one more module instance. */
function moduleEntry(manifestPath: string): string {
  const { exports, module, main = "index.js" } = readManifest(manifestPath);
  let target = exports;
  while (typeof target === "object" && target !== null) {
    const conditions = target as Record<string, unknown>;
    target = conditions["."] ?? conditions.import ?? conditions.default;
  }
  return toForwardSlash(join(dirname(manifestPath), typeof target === "string" ? target : (module ?? main)));
}

interface Copy {
  path: string;
  version: string;
}

/** An unreadable range, such as `catalog:`, accepts only the copy that is installed for it. */
function accepts({ range, copy }: Requirement, { path, version }: Copy): boolean {
  return parseRange(range)?.(version) ?? path === copy;
}

/** Points every import of a duplicated editor package at one installed copy. */
export function shareEditorPackages(ctx: ZfbSetupContext, packageRoot: string): void {
  // `zfb preview` serves finished files, so aliases have no effect there.
  if (ctx.command === "preview") return;

  const aliases: Array<{ name: string; entry: string; message: string }> = [];
  const conflicts: string[] = [];
  for (const [name, { copies: paths, hostCopy, requirements }] of readInstalled(ctx.projectRoot, packageRoot)) {
    if (paths.size < 2) continue;
    const copies = [...paths]
      .map((path): Copy => ({ path, version: readManifest(path).version ?? "unknown" }))
      .sort((a, b) => a.version.localeCompare(b.version, "en", { numeric: true }));
    const versions = new Set(copies.map(({ version }) => version));
    const summary = `${name} is installed ${copies.length} times (${[...versions].join(", ")})`;

    // The host's own copy comes first, then the newest.
    const usable = copies.filter((copy) => requirements.every((requirement) => accepts(requirement, copy)));
    const copy = usable.find(({ path }) => path === hostCopy) ?? usable.at(-1);
    if (copy) {
      aliases.push({
        name,
        entry: moduleEntry(copy.path),
        message: `${summary}. This build uses ${copy.version} for every import. Run \`pnpm dedupe\` (or \`npm dedupe\`) to keep one copy.`,
      });
      continue;
    }
    const objections = requirements
      .filter((requirement) => !copies.every((copy) => accepts(requirement, copy)))
      .map(({ by, range }) => `${by} asks for ${range}`);
    conflicts.push(
      `${summary}, and no copy satisfies every version range: ${[...new Set(objections)].join("; ")}. ` +
        "The Code panel can lose highlighting or stop working. " +
        "Run `pnpm dedupe` (or `npm dedupe`), or align these versions.",
    );
  }

  // Sharing one package while another stays split could separate copies that
  // belong together, so one conflict leaves every import as it is.
  if (conflicts.length > 0) {
    for (const message of conflicts) ctx.logger.warn(message);
    return;
  }
  for (const { name, entry, message } of aliases) {
    ctx.addAlias(name, entry);
    ctx.logger.info(message);
  }
}
