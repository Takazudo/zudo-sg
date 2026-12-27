#!/usr/bin/env node
// Foreign-install proof for `create-zudo-sg` (#737).
//
// This is deliberately an end-to-end check of the published package shapes:
// build and pack both packages, execute the packed initializer in a temporary
// directory outside this workspace, install the generated project, run the
// commands printed by the initializer, generate flat and nested components,
// and prove that the generated host can build and boot zfb dev. The normal
// mode replaces the template's engine range with a locally packed engine
// tarball because npm may lag main;
// --published-engine leaves that dependency exactly as shipped for the release
// gate.

import { runStarterBuild } from "./lib/starter-build.mjs";
import { spawn } from "node:child_process";
import { JSDOM } from "jsdom";
import { createServer } from "node:net";
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageManager = ["pnpm"];
const keep = process.argv.includes("--keep") || Boolean(process.env.ZUDO_SG_VERIFY_KEEP);
const publishedEngine = process.argv.includes("--published-engine");
const knownArgs = new Set(["--keep", "--published-engine"]);
const RELEASE_AGE_DEPENDENCY_NAMES = [
  "@takazudo/zfb",
  "@takazudo/zfb-runtime",
  "@takazudo/zfb-md-wasm",
  "@takazudo/zudo-doc",
  "@takazudo/zdtp",
];
const EXACT_SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(?:(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|[0-9A-Za-z-]*[A-Za-z-][0-9A-Za-z-]*))*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/u;

for (const argument of process.argv.slice(2)) {
  if (!knownArgs.has(argument)) {
    throw new Error(`Unknown argument: ${argument}`);
  }
}

function fail(message) {
  throw new Error(`[verify create-zudo-sg] ${message}`);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function compareStrings(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Run a command while streaming its output, preserving the useful failure log. */
function run(command, commandArgs, cwd, options = {}) {
  const env = options.env ?? { ...process.env, CI: process.env.CI ?? "true" };
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, commandArgs, {
      cwd,
      env,
      detached: options.detached ?? false,
      stdio: options.stdio ?? "inherit",
    });
    child.on("error", (error) => reject(new Error(`${command} could not start: ${error.message}`)));
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolvePromise();
        return;
      }
      reject(
        new Error(
          `${command} ${commandArgs.join(" ")} failed (${signal ? `signal ${signal}` : `exit code ${code}`})`,
        ),
      );
    });
  });
}

/** Capture command output for pack filenames without flooding the verifier log. */
function runCapture(command, commandArgs, cwd, options = {}) {
  const env = options.env ?? { ...process.env, CI: process.env.CI ?? "true" };
  return new Promise((resolvePromise, reject) => {
    let stdout = "";
    let stderr = "";
    const child = spawn(command, commandArgs, { cwd, env });
    child.stdout?.on("data", (chunk) => (stdout += String(chunk)));
    child.stderr?.on("data", (chunk) => (stderr += String(chunk)));
    child.on("error", (error) => reject(new Error(`${command} could not start: ${error.message}`)));
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolvePromise(`${stdout}\n${stderr}`);
        return;
      }
      reject(
        new Error(
          `${command} ${commandArgs.join(" ")} failed (${signal ? `signal ${signal}` : `exit code ${code}`}):\n${stdout}\n${stderr}`,
        ),
      );
    });
  });
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => resolvePort(typeof address === "object" && address ? address.port : 0));
    });
  });
}

async function waitForOk(url, timeoutMs, child, log) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (child.spawnError) fail(`zfb dev could not start: ${child.spawnError.message}`);
    if (child.exitCode !== null) fail(`zfb dev exited (${child.exitCode}) before answering ${url}:\n${log()}`);
    try {
      const response = await fetch(url);
      if (response.ok) return response;
    } catch {
      // zfb is still starting.
    }
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 500));
  }
  fail(`zfb dev did not answer ${url} within ${timeoutMs}ms:\n${log()}`);
}

function stopDevServer(child) {
  if (!child || child.exitCode !== null || child.pid === undefined) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    child.kill("SIGTERM");
  }
}

async function listFiles(directory) {
  const result = [];
  async function visit(current, prefix) {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await visit(fullPath, relative);
      } else if (entry.isFile()) {
        result.push(relative);
      } else {
        fail(`unexpected non-file template entry: ${relative}`);
      }
    }
  }
  await visit(directory, "");
  return result.sort();
}

async function packWorkspacePackage(selector, destination) {
  await mkdir(destination, { recursive: true });
  const before = new Set((await readdir(destination)).filter((entry) => entry.endsWith(".tgz")));
  await runCapture(
    packageManager[0],
    [...packageManager.slice(1), "--filter", selector, "pack", "--pack-destination", destination],
    root,
  );
  const after = (await readdir(destination)).filter((entry) => entry.endsWith(".tgz"));
  const created = after.filter((entry) => !before.has(entry));
  assert(created.length === 1, `expected one ${selector} tarball in ${destination}, found ${created.length}`);
  return path.join(destination, created[0]);
}

async function assertInitializerTarball(tarballPath) {
  const listing = await runCapture("tar", ["-tzf", tarballPath], root);
  const files = listing
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.replace(/^package\//u, ""));
  assert(files.includes("bin/create-zudo-sg.js"), "initializer tarball is missing bin/create-zudo-sg.js");
  assert(files.includes("dist/cli.js"), "initializer tarball is missing dist/cli.js");
  assert(files.includes("templates/default/package.json"), "initializer tarball is missing templates/default");
  return files;
}

async function extractInitializer(tarballPath, destination) {
  await mkdir(destination, { recursive: true });
  await run("tar", ["-xzf", tarballPath, "-C", destination], root);
  const packageRoot = path.join(destination, "package");
  assert(existsSync(path.join(packageRoot, "bin/create-zudo-sg.js")), "failed to extract the packed initializer bin");
  return packageRoot;
}

async function assertScaffoldShape(projectDir, packedTemplateDir) {
  const expected = (await listFiles(packedTemplateDir)).map((file) =>
    file === "_gitignore" ? ".gitignore" : file,
  );
  const actual = await listFiles(projectDir);
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `scaffold file set differs from the packed template:\nexpected: ${expected.join(", ")}\nactual: ${actual.join(", ")}`,
  );
  assert(existsSync(path.join(projectDir, ".gitignore")), "scaffold is missing .gitignore");
  assert(!existsSync(path.join(projectDir, "_gitignore")), "scaffold left the package-safe _gitignore name behind");

  for (const relative of actual) {
    const filePath = path.join(projectDir, relative);
    const content = await readFile(filePath);
    assert(!content.includes("@takazudo/zudo-icons"), `scaffold assumes an icon package in ${relative}`);
    assert(!content.includes("__PROJECT_NAME__"), `scaffold left __PROJECT_NAME__ in ${relative}`);
  }

  const manifest = JSON.parse(await readFile(path.join(projectDir, "package.json"), "utf8"));
  assert(manifest.name === "create-zudo-sg-proof", `scaffold package name is ${manifest.name}, expected create-zudo-sg-proof`);
  assert(manifest.dependencies?.["@takazudo/zudo-sg"], "scaffold package is missing @takazudo/zudo-sg");
  console.log(`OK — packed initializer scaffolded ${actual.length} files with .gitignore and no unresolved token.`);
}

async function assertScaffoldReleaseAgeExcludes(projectDir) {
  const workspacePath = path.join(projectDir, "pnpm-workspace.yaml");
  const workspace = await readFile(workspacePath, "utf8");
  const lines = workspace.split(/\r?\n/u);
  const keyIndex = lines.findIndex((line) => /^minimumReleaseAgeExclude:\s*$/u.test(line));
  assert(keyIndex !== -1, "scaffold workspace is missing minimumReleaseAgeExclude");

  const actual = [];
  for (let index = keyIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "") continue;
    if (!/^[ \t]/u.test(line)) break;
    if (line.trimStart().startsWith("#")) continue;
    const match = line.match(/^\s*-\s*["']([^"']+)["']\s*$/u);
    assert(match, `scaffold release-age entry is malformed: ${line}`);
    actual.push(match[1]);
  }

  for (const entry of actual) {
    const match = entry.match(/^(@takazudo\/[a-z0-9][a-z0-9._-]*)@(.+)$/u);
    assert(
      match !== null && EXACT_SEMVER.test(match[2]),
      `scaffold release-age entry is not an exact @takazudo semver: ${entry}`,
    );
  }

  const fixturePackage = JSON.parse(
    await readFile(path.join(root, "fixtures", "engine-host", "package.json"), "utf8"),
  );
  const styleguidePackage = JSON.parse(
    await readFile(path.join(root, "packages", "styleguide", "package.json"), "utf8"),
  );
  const zfbPackage = JSON.parse(
    await readFile(path.join(root, "node_modules", "@takazudo", "zfb", "package.json"), "utf8"),
  );
  const expected = [
    ...RELEASE_AGE_DEPENDENCY_NAMES.map(
      (name) => `${name}@${fixturePackage.dependencies?.[name]}`,
    ),
    `@takazudo/zudo-sg@${styleguidePackage.version}`,
    ...Object.entries(zfbPackage.dependencies ?? {})
      .filter(([name]) => name.startsWith("@takazudo/"))
      .map(([name, version]) => `${name}@${version}`),
    ...Object.entries(zfbPackage.optionalDependencies ?? {}).map(
      ([name, version]) => `${name}@${version}`,
    ),
  ].sort(compareStrings);

  assert(new Set(actual).size === actual.length, "scaffold release-age entries contain duplicates");
  assert(
    actual.every((entry, index) => index === 0 || compareStrings(actual[index - 1], entry) <= 0),
    "scaffold release-age entries are not sorted",
  );
  assert(
    JSON.stringify(actual) === JSON.stringify(expected),
    `scaffold release-age entries differ from the shipped pins:\nexpected: ${expected.join(", ")}\nactual: ${actual.join(", ")}`,
  );
  console.log(`OK — scaffold release-age exemptions contain ${actual.length} exact shipped pins.`);
}

async function gitCheckIgnore(projectDir, relativePath) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      "git",
      ["check-ignore", "--no-index", "--quiet", "--", relativePath],
      { cwd: projectDir },
    );
    child.on("error", (error) => reject(new Error(`git check-ignore could not start: ${error.message}`)));
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolvePromise(true);
        return;
      }
      if (code === 1) {
        resolvePromise(false);
        return;
      }
      reject(new Error(`git check-ignore ${relativePath} failed (${signal ? `signal ${signal}` : `exit code ${code}`})`));
    });
  });
}

async function assertScaffoldGitignore(projectDir) {
  await run("git", ["init", "--quiet"], projectDir);
  const ignoredPaths = [
    ".zfb/graph.bin",
    ".zfb-esbuild-entry-x.tsx",
    ".zfb-islands-tsconfig-x.json",
    ".zfb-virtual-x.mjs",
  ];
  await mkdir(path.join(projectDir, ".zfb"), { recursive: true });
  await writeFile(path.join(projectDir, ".zfb/graph.bin"), "artifact\n");
  for (const relativePath of ignoredPaths.slice(1)) {
    await writeFile(path.join(projectDir, relativePath), "artifact\n");
  }

  assert(
    !(await gitCheckIgnore(projectDir, "pnpm-lock.yaml")),
    "scaffold .gitignore unexpectedly ignores pnpm-lock.yaml",
  );
  for (const relativePath of ignoredPaths) {
    assert(
      await gitCheckIgnore(projectDir, relativePath),
      `scaffold .gitignore does not ignore ${relativePath}`,
    );
  }
  console.log("OK — scaffold .gitignore tracks pnpm-lock.yaml and ignores zfb artifacts.");
}

async function assertForeignPackage(hostDir) {
  const installed = await realpath(path.join(hostDir, "node_modules/@takazudo/zudo-sg"));
  const modules = `${await realpath(path.join(hostDir, "node_modules"))}${path.sep}`;
  assert(installed.startsWith(modules), `installed engine resolves outside the scratch node_modules: ${installed}`);
}

async function copyWithoutNodeModules(sourceDir, targetDir) {
  const nodeModulesDir = path.join(sourceDir, "node_modules");
  assert(!existsSync(targetDir), `frozen-install destination already exists: ${targetDir}`);
  await cp(sourceDir, targetDir, {
    recursive: true,
    filter(sourcePath) {
      return sourcePath !== nodeModulesDir && !sourcePath.startsWith(`${nodeModulesDir}${path.sep}`);
    },
  });
}

async function installLocalEngine(hostDir, engineTarball) {
  const tarballDir = path.join(hostDir, ".tarball");
  await mkdir(tarballDir, { recursive: true });
  const tarballName = path.basename(engineTarball);
  await cp(engineTarball, path.join(tarballDir, tarballName));

  const manifestPath = path.join(hostDir, "package.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const original = manifest.dependencies?.["@takazudo/zudo-sg"];
  assert(typeof original === "string" && !original.startsWith("file:"), `template engine dependency is not a published range: ${original}`);
  manifest.dependencies["@takazudo/zudo-sg"] = `file:.tarball/${tarballName}`;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  assert(manifest.dependencies["@takazudo/zudo-sg"] === `file:.tarball/${tarballName}`, "failed to override the template engine dependency with the packed tarball");
  console.log(`Using locally packed @takazudo/zudo-sg instead of ${original}.`);
}

async function assertGeneratedRegistry(hostDir, expectedCount = 6) {
  const registryPath = path.join(hostDir, "src/styleguide/sg-registry.ts");
  const registry = await readFile(registryPath, "utf8");
  const keys = [...registry.matchAll(/^\s*["'](\.\/[^"'\n]+\.stories\.tsx)["']\s*:/gmu)].map((match) => match[1]);
  const uniqueKeys = new Set(keys);
  assert(uniqueKeys.size === expectedCount, `generated registry contains ${uniqueKeys.size} stories, expected ${expectedCount} (${[...uniqueKeys].join(", ")})`);
  assert(!registry.includes("storyModules: Record<string, StoryModule> = {};"), "generated registry still contains the empty seed");
  console.log(`OK — generated registry contains ${expectedCount} stories (${[...uniqueKeys].join(", ")}).`);
}

const SCAFFOLD_PROOFS = [
  { name: "proof-flat", category: "Actions", nested: false },
  { name: "proof-nested", category: "Layout", nested: true },
];

async function assertNewComponentScaffolds(hostDir) {
  const generatedFiles = [];
  const generatedTests = [];
  for (const proof of SCAFFOLD_PROOFS) {
    const args = ["exec", "zudo-sg", "new-component", proof.name, "--category", proof.category];
    if (proof.nested) args.push("--nested");
    await run(packageManager[0], [...packageManager.slice(1), ...args], hostDir);

    const componentDir = proof.nested
      ? path.join("ui", proof.category.toLowerCase(), proof.name)
      : path.join("ui", proof.name);
    const componentPath = path.join(hostDir, componentDir, `${proof.name}.tsx`);
    const storyPath = path.join(hostDir, componentDir, `${proof.name}.stories.tsx`);
    const testPath = path.join(hostDir, componentDir, "__tests__", `${proof.name}.test.tsx`);
    const component = await readFile(componentPath, "utf8");
    const story = await readFile(storyPath, "utf8");
    const test = await readFile(testPath, "utf8");
    const pascalName = proof.name
      .split("-")
      .map((segment) => segment[0].toUpperCase() + segment.slice(1))
      .join("");

    assert(component.includes("const className = [base, variants[variant], cls].filter(Boolean).join(\" \");"),
      `${componentDir}/${proof.name}.tsx is missing its local class composition`);
    assert(!component.includes("lib/cx"), `${componentDir}/${proof.name}.tsx imports a host-local cx helper`);
    assert(story.includes('import type { StoryMeta, Story } from "@takazudo/zudo-sg/stories";'),
      `${componentDir}/${proof.name}.stories.tsx does not import the public story contract`);
    assert(story.includes(`import { ${pascalName}, type ${pascalName}Props } from "./${proof.name}";`),
      `${componentDir}/${proof.name}.stories.tsx does not import its runtime component`);
    assert(test.includes('from "@takazudo/zfb/zudo-react/testing"'),
      `${componentDir}/__tests__/${proof.name}.test.tsx does not use the public zudo-react test API`);
    assert(test.includes("test.dispose();") && test.includes("test.diagnostics"),
      `${componentDir}/__tests__/${proof.name}.test.tsx does not dispose and check diagnostics`);

    generatedFiles.push(componentPath, storyPath);
    generatedTests.push(testPath);
  }

  // Typecheck the emitted component/story modules with the consumer renderer
  // transform; Vitest below typechecks and runs each generated suite.
  console.log("Typechecking the emitted flat and nested component/story modules.");
  await run(packageManager[0], [
    ...packageManager.slice(1),
    "exec",
    "tsc",
    "--noEmit",
    "--strict",
    "--target",
    "ESNext",
    "--module",
    "ESNext",
    "--moduleResolution",
    "Bundler",
    "--jsx",
    "react-jsx",
    "--jsxImportSource",
    "@takazudo/zfb/zudo-react",
    ...generatedFiles,
  ], hostDir);
  console.log("Running the generated flat and nested component tests.");
  await run(packageManager[0], [...packageManager.slice(1), "test"], hostDir);
  await assertGeneratedRegistry(hostDir, 8);
  console.log(`OK — flat and nested scaffold imports resolve, and ${generatedTests.length} generated suites pass.`);
}

async function assertGeneratedTokenManifest(hostDir) {
  const manifestPath = path.join(hostDir, "src/styleguide/token-manifest.ts");
  assert(existsSync(manifestPath), "gen-token-manifest did not create src/styleguide/token-manifest.ts");
  const manifest = await readFile(manifestPath, "utf8");
  assert(manifest.length > 0, "generated token manifest is empty");
  assert(manifest.includes("--spacing-hsp-md"), "generated token manifest lacks --spacing-hsp-md");
  assert(manifest.includes('name: "neutral-0"'), "generated token manifest lacks palette tokens");
  console.log("OK — generated token manifest is populated with spacing and palette tokens.");
}

async function verifyStarterBuild(hostDir, base) {
  console.log(`Building packed starter at ${base}`);
  await runStarterBuild(hostDir);
  const dist = path.join(hostDir, "dist");
  for (const file of [
    "index.html", "docs/getting-started/index.html", "components/index.html",
    "components/button/index.html", "components/preview/index.html", "tokens/index.html", "404.html",
  ]) {
    const dom = new JSDOM(await readFile(path.join(dist, file), "utf8"));
    const doc = dom.window.document;
    try {
      assert(doc.doctype && doc.body.childElementCount, `missing HTML at ${base}${file}`);
      if (file === "components/button/index.html") {
        const src = doc.querySelector("iframe")?.getAttribute("src");
        assert(src?.startsWith(`${base}components/preview?`), `wrong preview base at ${base}${file}`);
        assert(new URL(src, "https://fixture.invalid").searchParams.get("slug") === "button",
          "preview iframe does not select the Button story");
      }
      if (file === "components/preview/index.html") {
        assert(doc.documentElement.hasAttribute("data-sg-preview-doc"), "missing preview document");
        assert(doc.querySelector(`link[rel="stylesheet"][href="${base}_zudo-sg/preview.css"]`),
          `missing standalone preview stylesheet at ${base}`);
      }
      const assets = doc.querySelectorAll('link[rel="stylesheet"][href], script[src]');
      assert(assets.length > 0, `missing assets at ${base}${file}`);
      for (const asset of assets) {
        const url = asset.getAttribute("href") ?? asset.getAttribute("src");
        assert(url.startsWith(base) && !url.startsWith("//"), `unexpected asset base at ${base}${file}`);
        const relative = new URL(url, "https://fixture.invalid").pathname.slice(base.length);
        assert((await stat(path.join(dist, relative))).size > 0, `empty asset at ${base}${file}`);
      }
    } finally {
      dom.window.close();
    }
  }
  console.log(`OK — HTML, preview iframe and assets at ${base}`);
}

async function assertBuildRoutes(hostDir) {
  const distDir = path.join(hostDir, "dist");
  const homepage = new JSDOM(await readFile(path.join(distDir, "index.html"), "utf8")).window.document;
  const shell = homepage.querySelector("main");
  assert(shell?.classList.contains("px-hsp-lg") && shell.classList.contains("gap-vsp-lg"),
    "starter homepage lacks its spaced, token-based main layout");
  const heading = shell.querySelector("h1[data-host-index]");
  assert(heading?.classList.contains("text-2xl") && heading.classList.contains("font-bold"),
    "starter homepage heading would lose its presentation to preflight");
  for (const href of ["/components", "/tokens"]) {
    const link = shell.querySelector(`nav a[href="${href}"]`);
    assert(link?.classList.contains("text-accent") && link.classList.contains("underline"),
      `starter homepage lacks a visibly styled ${href} link`);
  }
  const stylesheetPaths = [...homepage.querySelectorAll('link[rel="stylesheet"]')]
    .map((link) => link.getAttribute("href"))
    .filter((href) => href?.startsWith("/") && !href.startsWith("//"));
  const css = (await Promise.all(stylesheetPaths.map((href) => readFile(path.join(distDir, href), "utf8")))).join("\n");
  for (const selector of [".text-2xl", ".font-bold", ".px-hsp-lg", ".gap-vsp-lg", ".text-accent", ".underline"]) {
    assert(css.includes(`${selector}{`) || css.includes(`${selector} {`),
      `starter homepage stylesheet is missing ${selector}; check the pages @source directive`);
  }
  console.log("OK — starter homepage includes a styled shell, heading, navigation, and emitted wind candidates.");

  const componentEntries = await readdir(path.join(distDir, "components"), { withFileTypes: true });
  const slugs = componentEntries
    .filter((entry) => entry.isDirectory() && entry.name !== "preview")
    .map((entry) => entry.name)
    .sort();
  assert(slugs.length === 8, `expected 8 component detail routes after flat/nested scaffolding, found ${slugs.length} (${slugs.join(", ")})`);
  for (const slug of ["proof-flat", "proof-nested"]) {
    assert(slugs.includes(slug), `missing built route for scaffolded component ${slug}`);
  }
  for (const slug of slugs) {
    assert(existsSync(path.join(distDir, "components", slug, "index.html")), `missing /components/${slug}`);
  }

  const preview = await readFile(path.join(distDir, "components/preview/index.html"), "utf8");
  assert(!preview.includes("/styleguide/"), 'preview route contains a stale /styleguide/ link under base "/"');
  console.log(`OK — built /components, 8 component details including both scaffolds, /components/preview, /tokens, and /_zudo-sg/preview.css.`);
}

async function assertInternalLinks(hostDir) {
  // Reuse the repository checker with an absolute temp dist path. Its path
  // resolver treats /components/foo as dist/components/foo and therefore
  // catches stale /styleguide/... links that route-existence checks miss.
  await run(
    process.execPath,
    [path.join(root, "scripts/check-links.mjs"), `--dist=${path.join(hostDir, "dist")}`],
    hostDir,
  );
  console.log("OK — built dist has no broken internal links.");
}

async function bootDev(hostDir) {
  const port = await freePort();
  let log = "";
  let spawnError;
  const devServer = spawn(
    packageManager[0],
    [...packageManager.slice(1), "exec", "zfb", "dev", "--port", String(port)],
    {
      cwd: hostDir,
      env: { ...process.env, CI: process.env.CI ?? "true", NO_COLOR: "1" },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  devServer.once("error", (error) => {
    spawnError = error;
    devServer.spawnError = error;
    log += `\n${error.message}`;
  });
  devServer.stdout?.on("data", (chunk) => {
    log += String(chunk);
  });
  devServer.stderr?.on("data", (chunk) => {
    log += String(chunk);
  });

  try {
    const origin = `http://127.0.0.1:${port}`;
    if (spawnError) fail(`zfb dev could not start: ${spawnError.message}`);
    await waitForOk(`${origin}/components`, 300_000, devServer, () => log);
    await waitForOk(`${origin}/components/preview`, 300_000, devServer, () => log);
    assert(devServer.exitCode === null, `zfb dev exited unexpectedly after serving routes (${devServer.exitCode}):\n${log}`);
    console.log("OK — zfb dev booted once and served the injected routes under base \"/\".");
  } finally {
    stopDevServer(devServer);
  }
}

async function main() {
  const artifacts = await mkdtemp(path.join(os.tmpdir(), "create-zudo-sg-pack-"));
  const extraction = await mkdtemp(path.join(os.tmpdir(), "create-zudo-sg-extract-"));
  const scratch = await mkdtemp(path.join(os.tmpdir(), "create-zudo-sg-host-"));
  let hostDir;
  let frozenHostDir;

  try {
    console.log("Building create-zudo-sg and @takazudo/zudo-sg.");
    await run(packageManager[0], [...packageManager.slice(1), "--filter", "create-zudo-sg", "build"], root);
    await run(packageManager[0], [...packageManager.slice(1), "--filter", "@takazudo/zudo-sg", "build"], root);

    console.log(`Packing create-zudo-sg and @takazudo/zudo-sg -> ${artifacts}`);
    const initializerTarball = await packWorkspacePackage("create-zudo-sg", artifacts);
    const engineTarball = await packWorkspacePackage("@takazudo/zudo-sg", artifacts);
    await assertInitializerTarball(initializerTarball);
    const packedInitializer = await extractInitializer(initializerTarball, extraction);

    hostDir = path.join(scratch, "create-zudo-sg-proof");
    console.log(`Running packed initializer in ${scratch}: ${path.relative(scratch, hostDir)}`);
    await run(
      process.execPath,
      [path.join(packedInitializer, "bin/create-zudo-sg.js"), hostDir, "--yes", "--no-install"],
      scratch,
    );
    await assertScaffoldShape(hostDir, path.join(packedInitializer, "templates/default"));
    await assertScaffoldReleaseAgeExcludes(hostDir);
    await assertScaffoldGitignore(hostDir);

    if (publishedEngine) {
      console.log("--published-engine: installing the template's shipped @takazudo/zudo-sg range.");
    } else {
      await installLocalEngine(hostDir, engineTarball);
    }

    console.log("pnpm install (the initializer's printed next step)");
    await run(packageManager[0], [...packageManager.slice(1), "install"], hostDir);
    await assertForeignPackage(hostDir);

    frozenHostDir = path.join(scratch, "create-zudo-sg-frozen");
    console.log(`Copying the installed host without node_modules to ${frozenHostDir}.`);
    await copyWithoutNodeModules(hostDir, frozenHostDir);
    assert(existsSync(path.join(frozenHostDir, "pnpm-lock.yaml")), "first install did not create pnpm-lock.yaml");
    assert(!existsSync(path.join(frozenHostDir, "node_modules")), "frozen-install copy unexpectedly includes node_modules");
    console.log("pnpm install --frozen-lockfile (generated-lockfile proof)");
    await run(
      packageManager[0],
      [...packageManager.slice(1), "install", "--frozen-lockfile"],
      frozenHostDir,
    );
    await assertForeignPackage(frozenHostDir);
    console.log("OK — generated host lockfile installs from a clean copy with --frozen-lockfile.");

    console.log("pnpm gen-registry (the initializer's printed next step)");
    await run(packageManager[0], [...packageManager.slice(1), "gen-registry"], hostDir);
    await assertGeneratedRegistry(hostDir);

    console.log("pnpm gen-token-manifest (the initializer's printed next step)");
    await run(packageManager[0], [...packageManager.slice(1), "gen-token-manifest"], hostDir);
    await assertGeneratedTokenManifest(hostDir);

    console.log("tsc --noEmit -p tsconfig.json");
    await run(packageManager[0], [...packageManager.slice(1), "exec", "tsc", "--noEmit", "-p", "tsconfig.json"], hostDir);

    await assertNewComponentScaffolds(hostDir);

    await verifyStarterBuild(hostDir, "/");
    await assertBuildRoutes(hostDir);
    await assertInternalLinks(hostDir);
    // Exercise a non-root mount in the independent frozen consumer. Never
    // edit the generated workspace template or share a build lock.
    const configPath = path.join(frozenHostDir, "zfb.config.ts");
    const config = await readFile(configPath, "utf8");
    const mounted = config.replace('base: "/"', 'base: "/reference/"');
    assert(mounted !== config, "starter config no longer declares its root base");
    await writeFile(configPath, mounted);
    await run("pnpm", ["gen-registry"], frozenHostDir);
    await run("pnpm", ["gen-token-manifest"], frozenHostDir);
    await verifyStarterBuild(frozenHostDir, "/reference/");
    await bootDev(hostDir);

    console.log(`OK — packed create-zudo-sg generated and booted a foreign host${publishedEngine ? " with the published engine range" : " with the local engine tarball"}.`);
  } finally {
    if (keep) {
      console.log(
        `--keep: left artifacts at ${artifacts}, extraction at ${extraction}, host at ${hostDir ?? scratch}, and frozen host at ${frozenHostDir ?? "(not created)"}.`,
      );
    } else {
      await rm(artifacts, { recursive: true, force: true });
      await rm(extraction, { recursive: true, force: true });
      await rm(scratch, { recursive: true, force: true });
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
