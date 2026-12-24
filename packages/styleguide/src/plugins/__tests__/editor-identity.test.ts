import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { ZfbSetupContext } from "@takazudo/zfb/plugins";
import { afterEach, describe, expect, it } from "vitest";
import { toForwardSlash } from "../../host-paths.js";
import { shareEditorPackages } from "../editor-identity.js";

/** Package name → declared range and installed version. Either can be missing. */
type Edges = Record<string, [range: string | undefined, installed?: string]>;

interface Package {
  dependencies?: Edges;
  peerDependencies?: Edges;
  /** Published manifests keep these, but nothing installs them. */
  devDependencies?: Edges;
  /** Replaces the entry fields that all five packages publish. */
  entry?: Record<string, unknown>;
  /** Replaces the whole manifest file. */
  text?: string;
}

interface Tree {
  host: Edges;
  /** Keyed by `name@version`. A `_suffix` marks another folder with the same version. */
  packages: Record<string, Package>;
}

const PUBLISHED_ENTRY = {
  main: "dist/index.cjs",
  module: "dist/index.js",
  exports: { import: "./dist/index.js", require: "./dist/index.cjs" },
};

/** A host where every package is installed once, with the real packages' dependency shape. */
function cleanTree(): Tree {
  const peers: Edges = {
    "@codemirror/language": ["^6.12.4", "6.13.1"],
    "@codemirror/state": ["^6.7.1", "6.7.6"],
    "@codemirror/view": ["^6.43.8", "6.44.3"],
  };
  return {
    host: { ...peers, "@takazudo/zudo-sg": ["^1.0.0", "1.0.0"] },
    packages: {
      "@takazudo/zudo-sg@1.0.0": {
        dependencies: { "@takazudo/zudo-editor": ["^2.0.0", "2.0.0"] },
        peerDependencies: { ...peers },
      },
      "@takazudo/zudo-editor@2.0.0": {
        dependencies: { "@lezer/highlight": ["^1.2.5", "1.2.5"] },
        peerDependencies: { ...peers },
      },
      "@codemirror/language@6.13.1": {
        dependencies: {
          "@codemirror/state": ["^6.0.0", "6.7.6"],
          "@codemirror/view": ["^6.23.0", "6.44.3"],
          "@lezer/common": ["^1.5.0", "1.5.7"],
          "@lezer/highlight": ["^1.0.0", "1.2.5"],
        },
      },
      "@codemirror/view@6.44.3": { dependencies: { "@codemirror/state": ["^6.7.0", "6.7.6"] } },
      "@codemirror/state@6.7.6": {},
      "@lezer/highlight@1.2.5": { dependencies: { "@lezer/common": ["^1.3.0", "1.5.7"] } },
      "@lezer/common@1.5.7": {},
    },
  };
}

/** `cleanTree` as an old lockfile leaves it: highlight keeps an older `@lezer/common`. */
function splitTree(): Tree {
  const tree = cleanTree();
  tree.packages["@lezer/highlight@1.2.5"] = { dependencies: { "@lezer/common": ["^1.3.0", "1.5.2"] } };
  tree.packages["@lezer/common@1.5.2"] = {};
  return tree;
}

const nameOf = (id: string): string => id.slice(0, id.lastIndexOf("@"));
const ranges = (edges: Edges = {}): Record<string, string | undefined> =>
  Object.fromEntries(Object.entries(edges).map(([name, [range]]) => [name, range]));
const installedIds = (...groups: Array<Edges | undefined>): string[] =>
  groups.flatMap((edges) => Object.entries(edges ?? {})).flatMap(([name, [, version]]) => (version ? [`${name}@${version}`] : []));

function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value));
}

function writePackage(folder: string, id: string, pkg: Package): void {
  const { dependencies, peerDependencies, devDependencies, entry = PUBLISHED_ENTRY, text } = pkg;
  writeJson(join(folder, "package.json"), {
    name: nameOf(id),
    version: id.slice(id.lastIndexOf("@") + 1).split("_")[0],
    ...entry,
    dependencies: ranges(dependencies),
    peerDependencies: ranges(peerDependencies),
    devDependencies: ranges(devDependencies),
  });
  if (text !== undefined) writeFileSync(join(folder, "package.json"), text);
}

/** Every package in its own `.pnpm` folder, with symlinks to its dependencies beside it. */
function installWithPnpm(root: string, { host, packages }: Tree): void {
  const modulesOf = (id: string): string => join(root, "node_modules/.pnpm", id.replace("/", "+"), "node_modules");
  const link = (modules: string, id: string): void => {
    const path = join(modules, nameOf(id));
    mkdirSync(dirname(path), { recursive: true });
    symlinkSync(join(modulesOf(id), nameOf(id)), path, "dir");
  };
  for (const [id, pkg] of Object.entries(packages)) {
    writePackage(join(modulesOf(id), nameOf(id)), id, pkg);
    for (const target of installedIds(pkg.dependencies, pkg.peerDependencies)) link(modulesOf(id), target);
  }
  for (const id of installedIds(host)) link(join(root, "node_modules"), id);
}

/** One copy of each package at the root, and every other copy nested in the package that needs it. */
function installWithNpm(root: string, { host, packages }: Tree): void {
  const hoisted = new Map<string, string>();
  for (const id of [...installedIds(host), ...Object.keys(packages)]) {
    if (!hoisted.has(nameOf(id))) hoisted.set(nameOf(id), id);
  }
  const place = (id: string, parent: string): void => {
    const folder = join(parent, "node_modules", nameOf(id));
    const pkg = packages[id]!;
    writePackage(folder, id, pkg);
    for (const target of installedIds(pkg.dependencies, pkg.peerDependencies)) {
      if (hoisted.get(nameOf(target)) !== target) place(target, folder);
    }
  };
  for (const id of hoisted.values()) place(id, root);
}

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe.each([
  ["pnpm", installWithPnpm],
  ["npm", installWithNpm],
])("shareEditorPackages on a %s install", (layout, install) => {
  function setup(
    tree: Tree,
    { command = "build", hostField = "dependencies" }: { command?: ZfbSetupContext["command"]; hostField?: string } = {},
  ) {
    const root = realpathSync(mkdtempSync(join(tmpdir(), "zudo-sg-editor-identity-")));
    roots.push(root);
    install(root, tree);
    writeJson(join(root, "package.json"), { name: "host", [hostField]: ranges(tree.host) });

    const aliases: Record<string, string> = {};
    const info: string[] = [];
    const warnings: string[] = [];
    const ctx = {
      command,
      projectRoot: root,
      addAlias: (from: string, to: string) => void (aliases[from] = to),
      logger: { info: (message: string) => info.push(message), warn: (message: string) => warnings.push(message) },
    };
    shareEditorPackages(ctx as unknown as ZfbSetupContext, realpathSync(join(root, "node_modules/@takazudo/zudo-sg")));
    return { root, aliases, info, warnings };
  }

  function expectNoAction(result: ReturnType<typeof setup>): void {
    expect(result).toEqual({ root: result.root, aliases: {}, info: [], warnings: [] });
  }

  /** The version behind each alias, after checking that it names the package's ES module file. */
  function versions(aliases: Record<string, string>): Record<string, string> {
    return Object.fromEntries(
      Object.entries(aliases).map(([name, target]) => {
        expect(target.endsWith(`/node_modules/${name}/dist/index.js`)).toBe(true);
        const manifest = JSON.parse(readFileSync(join(dirname(target), "../package.json"), "utf8")) as { version: string };
        return [name, manifest.version];
      }),
    );
  }

  it("does nothing when every package is installed once", () => {
    expectNoAction(setup(cleanTree()));
  });

  it("uses the newest copy for every import when two versions are installed", () => {
    const { aliases, info, warnings } = setup(splitTree());
    expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.7" });
    expect(info).toEqual([
      "@lezer/common is installed 2 times (1.5.2, 1.5.7). This build uses 1.5.7 for every import. " +
        "Run `pnpm dedupe` (or `npm dedupe`) to keep one copy.",
    ]);
    expect(warnings).toEqual([]);
  });

  it("compares version numbers, not their text", () => {
    const tree = cleanTree();
    tree.packages["@codemirror/language@6.13.1"]!.dependencies!["@lezer/common"] = ["^1.5.8", "1.5.9"];
    tree.packages["@lezer/highlight@1.2.5"]!.dependencies!["@lezer/common"] = ["^1.3.0", "1.5.10"];
    Object.assign(tree.packages, { "@lezer/common@1.5.9": {}, "@lezer/common@1.5.10": {} });
    const { aliases, info } = setup(tree);
    expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.10" });
    expect(info[0]).toContain("1.5.9, 1.5.10)");
  });

  it.each(["@takazudo/zudo-editor@2.0.0", "@takazudo/zudo-sg@1.0.0"])("treats another folder with the same version below %s as a second copy", (id) => {
    const tree = cleanTree();
    tree.packages[id]!.peerDependencies!["@codemirror/state"] = ["^6.7.1", "6.7.6_other"];
    tree.packages["@codemirror/state@6.7.6_other"] = {};
    const { root, aliases, info } = setup(tree);
    expect(aliases).toEqual({
      "@codemirror/state": toForwardSlash(join(realpathSync(join(root, "node_modules/@codemirror/state")), "dist/index.js")),
    });
    expect(info[0]).toContain("@codemirror/state is installed 2 times (6.7.6).");
  });

  it("prefers the host's own copy over a newer one", () => {
    const tree = cleanTree();
    tree.host["@codemirror/view"] = ["~6.43.8", "6.43.9"];
    tree.packages["@codemirror/view@6.43.9"] = { dependencies: { "@codemirror/state": ["^6.7.0", "6.7.6"] } };
    const { aliases, warnings } = setup(tree);
    expect(versions(aliases)).toEqual({ "@codemirror/view": "6.43.9" });
    expect(warnings).toEqual([]);
  });

  it("counts a copy that the host can import without declaring it", () => {
    const tree = cleanTree();
    tree.host["@lezer/common"] = [undefined, "1.5.2"];
    tree.packages["@lezer/common@1.5.2"] = {};
    expect(versions(setup(tree).aliases)).toEqual({ "@lezer/common": "1.5.2" });
  });

  it("passes over a host copy that another package's range excludes", () => {
    const tree = cleanTree();
    tree.host["@codemirror/state"] = ["^6.0.0", "6.5.0"];
    tree.packages["@codemirror/state@6.5.0"] = {};
    const { aliases, warnings } = setup(tree);
    expect(versions(aliases)).toEqual({ "@codemirror/state": "6.7.6" });
    expect(warnings).toEqual([]);
  });

  it("prefers a copy that satisfies a range which the host copy breaks", () => {
    const tree = cleanTree();
    tree.host["@codemirror/view"] = ["^6.0.0", "6.40.0"];
    for (const id of ["@takazudo/zudo-sg@1.0.0", "@takazudo/zudo-editor@2.0.0"]) {
      tree.packages[id]!.peerDependencies!["@codemirror/view"] = ["^6.43.8", "6.40.0"];
    }
    tree.packages["@codemirror/view@6.40.0"] = { dependencies: { "@codemirror/state": ["^6.0.0", "6.7.6"] } };
    const { aliases, warnings } = setup(tree);
    expect(versions(aliases)).toEqual({ "@codemirror/view": "6.44.3" });
    expect(warnings).toEqual([]);
  });

  it("shares every package that is split", () => {
    const tree = splitTree();
    tree.packages["@codemirror/language@6.13.1"]!.dependencies!["@codemirror/view"] = ["^6.23.0", "6.40.0"];
    tree.packages["@codemirror/view@6.40.0"] = { dependencies: { "@codemirror/state": ["^6.5.0", "6.6.0"] } };
    tree.packages["@codemirror/state@6.6.0"] = {};
    const { aliases, info } = setup(tree);
    expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.7", "@codemirror/state": "6.7.6", "@codemirror/view": "6.44.3" });
    expect(info).toHaveLength(3);
  });

  it.each(["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"])("warns about a conflicting pin in %s and leaves every import alone", (hostField) => {
    const tree = splitTree();
    tree.host["@codemirror/state"] = ["6.5.0", "6.5.0"];
    tree.packages["@codemirror/state@6.5.0"] = {};
    const { aliases, info, warnings } = setup(tree, { hostField });
    expect(aliases).toEqual({});
    expect(info).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/^@codemirror\/state is installed \d times \(6\.5\.0, 6\.7\.6\), and no copy satisfies/u);
    expect(warnings[0]).toContain("your package.json asks for 6.5.0");
    expect(warnings[0]).toContain("@takazudo/zudo-sg@1.0.0 asks for ^6.7.1");
    expect(warnings[0]).toContain("@codemirror/view@6.44.3 asks for ^6.7.0");
    // Both copies satisfy this one, so it is no part of the conflict.
    expect(warnings[0]).not.toContain("@codemirror/language@6.13.1");
    expect(warnings[0]).toContain("Run `pnpm dedupe` (or `npm dedupe`), or align these versions.");
  });

  it("warns about two majors", () => {
    const tree = cleanTree();
    tree.packages["@lezer/highlight@1.2.5"] = { dependencies: { "@lezer/common": ["^2.0.0", "2.0.1"] } };
    tree.packages["@lezer/common@2.0.1"] = {};
    const { aliases, warnings } = setup(tree);
    expect(aliases).toEqual({});
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("@codemirror/language@6.13.1 asks for ^1.5.0");
    expect(warnings[0]).toContain("@lezer/highlight@1.2.5 asks for ^2.0.0");
  });

  it("reads a pnpm catalog range as compatible with the installed version", () => {
    const tree = cleanTree();
    tree.host["@codemirror/state"] = ["catalog:", "6.5.0"];
    tree.packages["@codemirror/state@6.5.0"] = {};
    const { aliases, warnings } = setup(tree);
    expect(versions(aliases)).toEqual({ "@codemirror/state": "6.7.6" });
    expect(warnings).toEqual([]);
  });

  it("takes only the installed copy for a range it cannot read", () => {
    const tree = splitTree();
    tree.host["@lezer/common"] = ["file:vendor/common", "1.5.2"];
    const shared = setup(tree);
    expect(versions(shared.aliases)).toEqual({ "@lezer/common": "1.5.2" });
    expect(shared.warnings).toEqual([]);

    tree.packages["@codemirror/language@6.13.1"]!.dependencies!["@lezer/common"] = ["^1.5.4", "1.5.7"];
    const conflict = setup(tree);
    expect(conflict.aliases).toEqual({});
    expect(conflict.warnings).toHaveLength(1);
    expect(conflict.warnings[0]).toContain("@codemirror/language@6.13.1 asks for ^1.5.4; your package.json asks for file:vendor/common.");
  });

  describe("with another editor in the host", () => {
    function withWidget(tree: Tree, range: string, version: string): Tree {
      tree.host["ui-kit"] = ["^1.0.0", "1.0.0"];
      tree.packages["ui-kit@1.0.0"] = { dependencies: { widget: ["^3.0.0", "3.0.0"] } };
      tree.packages["widget@3.0.0"] = { dependencies: { "@lezer/common": [range, version] } };
      tree.packages[`@lezer/common@${version}`] = {};
      return tree;
    }

    it("leaves its separate copy alone while the Code panel has one", () => {
      expectNoAction(setup(withWidget(cleanTree(), "^0.16.0", "0.16.1")));
    });

    it("warns instead of giving it a version that it does not accept", () => {
      const { aliases, warnings } = setup(withWidget(splitTree(), "^0.16.0", "0.16.1"));
      expect(aliases).toEqual({});
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain("(0.16.1, 1.5.2, 1.5.7)");
      expect(warnings[0]).toContain("widget@3.0.0 asks for ^0.16.0");
    });

    it("names it without a version when it has none, like many workspace packages", () => {
      const tree = withWidget(splitTree(), "^0.16.0", "0.16.1");
      tree.packages["widget@3.0.0"]!.entry = { version: undefined };
      expect(setup(tree).warnings[0]).toContain("; widget asks for ^0.16.0");
    });

    it("shares a version that it accepts", () => {
      const { aliases, warnings } = setup(withWidget(splitTree(), ">=1.0.0 <1.5.7", "1.5.0"));
      expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.2" });
      expect(warnings).toEqual([]);
    });

    it("ignores a range that its installed copy already breaks", () => {
      const { aliases, warnings } = setup(withWidget(splitTree(), "^0.16.0", "1.5.7"));
      expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.7" });
      expect(warnings).toEqual([]);
    });

    // Moving only its `view` would mix it with a `state` that the new `view` does not use.
    it("shares every package that it has a separate copy of", () => {
      const tree = withWidget(splitTree(), "^1.0.0", "1.5.0");
      const own = { "@codemirror/state": ["^6.0.0", "6.6.0"], "@codemirror/view": ["^6.0.0", "6.42.0"] } satisfies Edges;
      Object.assign(tree.packages["widget@3.0.0"]!.dependencies!, own);
      tree.packages["@codemirror/view@6.42.0"] = { dependencies: { "@codemirror/state": ["^6.0.0", "6.6.0"] } };
      tree.packages["@codemirror/state@6.6.0"] = {};
      const { aliases, warnings } = setup(tree);
      expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.7", "@codemirror/state": "6.7.6", "@codemirror/view": "6.44.3" });
      expect(warnings).toEqual([]);
    });
  });

  it("reads past a package whose manifest is not valid JSON", () => {
    const tree = splitTree();
    tree.host.old = ["^1.0.0", "1.0.0"];
    tree.packages["old@1.0.0"] = { text: '\uFEFF{ "name": "old" }' };
    expect(versions(setup(tree).aliases)).toEqual({ "@lezer/common": "1.5.7" });
  });

  it("skips an optional peer that is not installed", () => {
    const tree = splitTree();
    tree.packages["@takazudo/zudo-editor@2.0.0"]!.peerDependencies!["@codemirror/search"] = ["^6.7.3"];
    // Under npm, a package finds the copy at the root even without a link of its own.
    if (layout === "pnpm") tree.packages["@codemirror/state@6.7.6"]!.peerDependencies = { "@lezer/common": ["^2.0.0"] };
    const { aliases, warnings } = setup(tree);
    expect(versions(aliases)).toEqual({ "@lezer/common": "1.5.7" });
    expect(warnings).toEqual([]);
  });

  it("ignores what an installed package needs only for its own development", () => {
    const tree = splitTree();
    tree.packages["@lezer/highlight@1.2.5"]!.dependencies!["@lezer/common"] = ["1.5.2", "1.5.2"];
    tree.packages["@codemirror/language@6.13.1"]!.devDependencies = { "@lezer/common": ["1.5.7"] };
    expect(versions(setup(tree).aliases)).toEqual({ "@lezer/common": "1.5.2" });
  });

  it("follows a dependency cycle once", () => {
    const tree = splitTree();
    tree.packages["@codemirror/state@6.7.6"] = { dependencies: { "@codemirror/view": ["^6.0.0", "6.44.3"] } };
    expect(versions(setup(tree).aliases)).toEqual({ "@lezer/common": "1.5.7" });
  });

  it("does nothing when the editor cannot be resolved", () => {
    const tree = splitTree();
    tree.packages["@takazudo/zudo-sg@1.0.0"]!.dependencies = {};
    delete tree.packages["@takazudo/zudo-editor@2.0.0"];
    expectNoAction(setup(tree));
  });

  it("does nothing for `zfb preview`", () => {
    expectNoAction(setup(splitTree(), { command: "preview" }));
  });

  it.each([
    ["conditions under a \".\" key", { exports: { ".": { require: "./dist/index.cjs", import: "./dist/index.js" } } }],
    ["nested conditions", { exports: { import: { types: "./dist/index.d.ts", default: "./dist/index.js" } } }],
    ["a module field without exports", { main: "dist/index.cjs", module: "dist/index.js" }],
  ])("finds the ES module entry from %s", (_shape, entry) => {
    const tree = splitTree();
    tree.packages["@lezer/common@1.5.7"] = { entry };
    expect(versions(setup(tree).aliases)).toEqual({ "@lezer/common": "1.5.7" });
  });
});
