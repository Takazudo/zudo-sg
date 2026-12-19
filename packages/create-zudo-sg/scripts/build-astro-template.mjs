import { copyFileSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const fixture = fileURLToPath(new URL("../../../fixtures/astro-react/", import.meta.url));
const target = fileURLToPath(new URL("../dist/astro-react/", import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const versions = new Map(
  ["styleguide", "react", "vite"].map((directory) => {
    const { name, version } = readJson(new URL(`../../${directory}/package.json`, import.meta.url));
    return [name, `^${version}`];
  }),
);

// Keep build output, dev caches and local tarballs out of published starters.
const paths = globSync(
  [
    ".gitignore",
    "package.json",
    "pnpm-workspace.yaml",
    "mise.toml",
    "README.md",
    "apps/*/{package,tsconfig}.json",
    "apps/*/*.mjs",
    "apps/website/src/pages/*.astro",
    "apps/styleguide/zfb.config.ts",
    "apps/styleguide/pages/**/*.tsx",
    "apps/styleguide/src/styleguide/.gitkeep",
    "apps/styleguide/src/config/*.ts",
    "apps/styleguide/src/styles/*.css",
    "packages/ui/{package,tsconfig}.json",
    "packages/ui/src/*.{svg,tsx,css}",
  ],
  { cwd: fixture },
);
for (const path of paths) {
  const source = join(fixture, path);
  const destination = join(target, path === ".gitignore" ? "_gitignore" : path);
  mkdirSync(dirname(destination), { recursive: true });
  if (path.endsWith("package.json")) {
    const manifest = readJson(source);
    if (path === "package.json") manifest.name = "__PROJECT_NAME__";
    for (const deps of [manifest.dependencies, manifest.devDependencies]) {
      for (const [name, range] of versions) {
        if (deps?.[name]) deps[name] = range;
      }
    }
    writeFileSync(destination, JSON.stringify(manifest, null, 2) + "\n");
  } else {
    copyFileSync(source, destination);
  }
}
