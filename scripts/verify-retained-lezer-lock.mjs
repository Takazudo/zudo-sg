// #963: a consumer lock can keep two copies of a CodeMirror or Lezer package
// through any number of upgrades. Proves on packed hosts outside this workspace
// that the engine makes such a host build with one copy:
//
//   control   a clean install highlights, and the build reports no duplicate.
//   retained  a valid old lock keeps two `@lezer/common` copies. The engine
//             without its fix loses highlighting in the known way. An ordinary
//             upgrade to the real engine keeps the split and highlights, in
//             `zfb build` and in `zfb dev`.
//   wide      two copies of every package that the engine shares highlight too.
//
// No host runs `pnpm dedupe`. The three hosts run side by side.
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import {
  assert,
  assertForeignPackage,
  assertTarballShape,
  copyFixtureDir,
  freePort,
  packEngine,
  runCapture,
  stopDevServerAndWait,
  waitForOk,
} from "./verify-styleguide-install.mjs";
import { BASE, launchChromium, startBuiltHost } from "./verify-styleguide-install-browser.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const oldCommon = "1.5.2";
const duplicateNotice = /(@\S+) is installed \d+ times \([^)]+\)\. This build uses \S+ for every import\./gu;

export function isExpectedHighlightFailure(error) {
  // Production minification renames the unminified `tags` identifier (the
  // packed proof reports `s`). Require the exact plugin/type failure and the
  // complete highlighter path, rather than accepting any iterable exception.
  return error.type === "console"
    && /^CodeMirror plugin crashed: TypeError: [A-Za-z_$][\w$]* is not iterable\n/u.test(error.text)
    && ["HighlightStyle.style", "highlightTags", "HighlightBuilder.highlightRange", "highlightTree", "TreeHighlighter.buildDeco"]
      .every(frame => error.text.includes(`\n    at ${frame} (`));
}

const highlightEdge = /^(  '@lezer\/highlight@[^'\n]+':\n(?: {4}[^\n]*\n)*? {6}'@lezer\/common': )(\d+\.\d+\.\d+)$/gmu;

/** The `@lezer/common` version that a pnpm lock gives to `@lezer/highlight`. */
export function lockedHighlightCommon(lock) {
  const edges = [...lock.matchAll(highlightEdge)];
  assert(edges.length === 1, `expected one highlight → common edge in the lock, found ${edges.length}`);
  return edges[0][2];
}

/** Turns a clean lock into an old one: `@lezer/highlight` keeps an earlier `@lezer/common`. */
export function seedRetainedLock(lock, integrity) {
  assert(/^sha512-[A-Za-z0-9+/=]+$/u.test(integrity), "invalid published common integrity");
  const shared = lockedHighlightCommon(lock);
  assert(shared !== oldCommon, `the clean lock already resolves ${oldCommon}`);
  const packageRecord = `  '@lezer/common@${shared}':\n    resolution:`;
  const snapshot = `  '@lezer/common@${shared}': {}`;
  for (const record of [packageRecord, snapshot]) {
    assert(lock.split(record).length === 2, `expected exactly one lock record like ${JSON.stringify(record)}`);
  }
  return lock
    .replace(highlightEdge, `$1${oldCommon}`)
    .replace(packageRecord, `  '@lezer/common@${oldCommon}':\n    resolution: {integrity: ${integrity}}\n\n${packageRecord}`)
    .replace(snapshot, `  '@lezer/common@${oldCommon}': {}\n\n${snapshot}`);
}

/** Every CodeMirror and Lezer dependency that the installed engine's editor reaches, read from disk. */
export async function installedEdges(host) {
  const manifestOf = async directory => JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
  const resolve = async (name, from) => {
    for (let directory = from; ; directory = path.dirname(directory)) {
      const candidate = path.join(directory, "node_modules", name);
      if (existsSync(candidate)) return await realpath(candidate);
      if (directory === path.dirname(directory)) return null;
    }
  };
  const edges = [];
  const visited = new Set();
  const visit = async directory => {
    if (visited.has(directory)) return;
    visited.add(directory);
    const { name: by, dependencies, peerDependencies } = await manifestOf(directory);
    for (const [name, range] of Object.entries({ ...peerDependencies, ...dependencies })) {
      if (!/^@(?:codemirror|lezer)\//u.test(name)) continue;
      const target = await resolve(name, directory);
      if (target === null) continue;
      edges.push({ by, name, range, version: (await manifestOf(target)).version, target });
      await visit(target);
    }
  };
  await visit(await resolve("@takazudo/zudo-editor", await resolve("@takazudo/zudo-sg", host)));
  return edges;
}

/** Whether `version` is in a caret range at or above 1.0.0, the only kind these packages declare. */
function inCaretRange(version, range) {
  const minimum = /^\^([1-9]\d*)\.(\d+)\.(\d+)$/u.exec(range)?.slice(1).map(Number);
  assert(minimum, `unexpected range ${range}`);
  const actual = version.split(".").map(Number);
  return actual[0] === minimum[0] && (actual[1] - minimum[1] || actual[2] - minimum[2]) >= 0;
}

export async function browserProof(browser, origin, split, evidenceFile) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.setDefaultTimeout(60_000);
  const errors = [], failedRequests = [];
  const observed = { expectedSplit: split, status: "running", syntax: null, errors, failedRequests,
    liveCssApplied: false, liveCssCleared: false, hostIsolated: false };
  page.on("pageerror", error => errors.push({ type: "pageerror", text: error.message }));
  page.on("console", message => { if (message.type() === "error") errors.push({ type: "console", text: message.text() }); });
  page.on("response", response => { if (response.status() >= 400) failedRequests.push(`${response.status()} ${response.url()}`); });
  page.on("requestfailed", request => failedRequests.push(`${request.failure()?.errorText} ${request.url()}`));
  try {
    await page.goto(`${origin}${BASE}components/button`, { waitUntil: "domcontentloaded" });
    const panel = page.locator("#sg-code-panel");
    const source = panel.locator('[data-sg-code-region="source"] .cm-content').first();
    const css = panel.getByRole("textbox", { name: /^Live CSS for / });
    await source.waitFor();
    await css.waitFor();
    assert((await source.textContent()).includes("Button"), "packed TSX source was not displayed");
    const iframe = page.locator('iframe[src*="/components/preview"]').first();
    await iframe.scrollIntoViewIfNeeded();
    await iframe.waitFor();
    const frame = await (await iframe.elementHandle()).contentFrame();
    assert(frame, "packed preview frame is missing");
    await frame.locator("[data-ui-button]").waitFor({ state: "visible" });
    const before = await frame.locator("body").evaluate(body => getComputedStyle(body).outlineWidth);
    const hostBefore = await page.locator("body").evaluate(body => getComputedStyle(body).outlineWidth);
    // Keyboard editing exercises CodeMirror's input path even when its syntax
    // plugin has failed; construction/edit success alone was the #963 gap.
    await css.click();
    await css.press("ControlOrMeta+a");
    await page.keyboard.insertText("body { outline: 3px solid rgb(1, 2, 3); }");
    await frame.waitForFunction(() => getComputedStyle(document.body).outlineWidth === "3px");
    observed.liveCssApplied = true;
    if (!split) {
      await source.locator(".cm-line span[class]").first().waitFor({ state: "attached" });
      await css.locator(".cm-line span[class]").first().waitFor({ state: "attached" });
    }
    const syntax = {
      source: await source.locator(".cm-line span[class]").allTextContents(),
      css: await css.locator(".cm-line span[class]").allTextContents(),
    };
    observed.syntax = syntax;
    if (split) {
      assert(syntax.source.length === 0 && syntax.css.length === 0, `seeded split unexpectedly highlights: ${JSON.stringify(syntax)}`);
      assert(errors.filter(isExpectedHighlightFailure).length >= 2,
        `seeded split did not reproduce both syntax plugin failures; observed errors: ${JSON.stringify(errors)}`);
      assert(errors.every(isExpectedHighlightFailure), `unexpected negative-control browser errors: ${JSON.stringify(errors)}`);
    } else {
      assert(syntax.source.join("").includes("Button"), "packed TSX syntax tokens are absent");
      assert(syntax.css.join("").includes("outline"), "edited CSS syntax tokens are absent");
      assert(errors.length === 0, `browser errors: ${JSON.stringify(errors)}`);
    }
    assert(await page.locator("body").evaluate(body => getComputedStyle(body).outlineWidth) === hostBefore, "Live CSS leaked into host chrome");
    observed.hostIsolated = true;
    await css.press("ControlOrMeta+a");
    await css.press("Backspace");
    await frame.waitForFunction(previous => getComputedStyle(document.body).outlineWidth === previous, before);
    observed.liveCssCleared = true;
    assert(await page.locator("body").evaluate(body => getComputedStyle(body).outlineWidth) === hostBefore, "clearing CSS changed host chrome");
    assert(failedRequests.length === 0, `failed browser requests: ${JSON.stringify(failedRequests)}`);
    assert(split ? errors.every(isExpectedHighlightFailure) : errors.length === 0,
      `unexpected browser errors after clearing CSS: ${JSON.stringify(errors)}`);
    observed.status = "passed";
    return observed;
  } catch (error) {
    observed.status = "failed";
    observed.failure = String(error);
    throw error;
  } finally {
    if (evidenceFile) await writeFile(evidenceFile, `${JSON.stringify(observed, null, 2)}\n`);
    await page.close();
  }
}

/** The same tarball with only the fix switched off, so the negative control outlives zfb upgrades. */
async function packWithoutFix(tarball, directory) {
  await mkdir(directory, { recursive: true });
  await runCapture("tar", ["-xzf", tarball, "-C", directory], root);
  const fix = path.join(directory, "package/dist/plugins/editor-identity.js");
  assert(existsSync(fix), "the packed engine no longer has dist/plugins/editor-identity.js");
  await writeFile(fix, "export function shareEditorPackages() {}\n");
  const result = path.join(directory, "engine-without-fix.tgz");
  await runCapture("tar", ["-czf", result, "-C", directory, "package"], root);
  return result;
}

class Host {
  constructor(scratch, name, browser) {
    this.name = name;
    this.browser = browser;
    this.directory = path.join(scratch, name);
    this.evidence = path.join(scratch, "evidence", name);
  }

  log(message) {
    console.log(`[${this.name}] ${message}`);
  }

  async create() {
    await copyFixtureDir(path.join(root, "fixtures/engine-host"), this.directory);
    await mkdir(path.join(this.directory, ".tarball"));
    await mkdir(this.evidence, { recursive: true });
  }

  file(name) {
    return path.join(this.directory, name);
  }

  /** Points the host at a packed engine. Every tarball keeps its own name, so pnpm sees a new package. */
  async setEngine(tarball) {
    const file = `.tarball/${path.basename(tarball)}`;
    await cp(tarball, this.file(file));
    const manifest = JSON.parse(await readFile(this.file("package.json"), "utf8"));
    manifest.dependencies["@takazudo/zudo-sg"] = `file:${file}`;
    await writeFile(this.file("package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  }

  async pnpm(label, args) {
    const output = await runCapture("pnpm", args, this.directory, true);
    await writeFile(path.join(this.evidence, `${label}.log`), output);
    return output;
  }

  /** Asserts which packages are installed twice, and that every edge is valid under its declared range. */
  async assertDuplicates(label, expected) {
    await assertForeignPackage(this.directory);
    const edges = await installedEdges(this.directory);
    await writeFile(path.join(this.evidence, `${label}-edges.json`), `${JSON.stringify(edges, null, 2)}\n`);
    const copies = Map.groupBy(edges, ({ name }) => name);
    const duplicates = [...copies].filter(([, group]) => new Set(group.map(({ target }) => target)).size > 1).map(([name]) => name);
    assert(JSON.stringify(duplicates.sort()) === JSON.stringify([...expected].sort()),
      `${this.name} has duplicates of ${JSON.stringify(duplicates)}, expected ${JSON.stringify(expected)}`);
    for (const { by, name, range, version } of edges) {
      assert(inCaretRange(version, range), `${this.name} installs ${name}@${version}, which ${by} does not accept (${range})`);
    }
  }

  assertReported(output, expected) {
    const reported = [...output.matchAll(duplicateNotice)].map(([, name]) => name);
    assert(JSON.stringify(reported.sort()) === JSON.stringify([...expected].sort()),
      `${this.name} reported duplicates of ${JSON.stringify(reported)}, expected ${JSON.stringify(expected)}:\n${output}`);
  }

  /** Builds over any earlier output, as an upgraded host does. */
  async proveBuild(label, { split = false, reported = [] } = {}) {
    this.assertReported(await this.pnpm(`${label}-build`, ["exec", "zfb", "build"]), reported);
    const server = await startBuiltHost(this.file("dist"));
    try {
      await browserProof(this.browser, server.origin, split, path.join(this.evidence, `${label}-browser.json`));
    } finally {
      await server.close();
    }
    this.log(split ? `zfb build (${label}): highlighting fails as expected` : `zfb build (${label}): highlighting works`);
  }

  async proveDev(reported) {
    const port = await freePort();
    let output = "";
    const child = spawn("pnpm", ["exec", "zfb", "dev", "--port", String(port)], {
      cwd: this.directory,
      env: { ...process.env, NO_COLOR: "1" },
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    for (const stream of [child.stdout, child.stderr]) stream.on("data", chunk => { output += String(chunk); });
    try {
      const origin = `http://127.0.0.1:${port}`;
      await waitForOk(`${origin}${BASE}components/button`, 120_000, child, () => output);
      this.assertReported(output, reported);
      await browserProof(this.browser, origin, false, path.join(this.evidence, "dev-browser.json"));
    } finally {
      await stopDevServerAndWait(child);
      await writeFile(path.join(this.evidence, "dev.log"), output);
    }
    this.log("zfb dev: highlighting works");
  }
}

async function proveControl(host, engine) {
  await host.create();
  await host.setEngine(engine);
  await host.pnpm("install", ["install", "--no-frozen-lockfile"]);
  await host.assertDuplicates("installed", []);
  await host.proveBuild("clean");
}

async function proveRetained(host, engine, engineWithoutFix) {
  await host.create();
  await host.setEngine(engineWithoutFix);
  await host.pnpm("resolve", ["install", "--lockfile-only", "--no-frozen-lockfile"]);
  const readLock = () => readFile(host.file("pnpm-lock.yaml"), "utf8");
  const integrity = JSON.parse(await runCapture("pnpm", ["view", `@lezer/common@${oldCommon}`, "dist.integrity", "--json"], host.directory));
  await writeFile(host.file("pnpm-lock.yaml"), seedRetainedLock(await readLock(), integrity));
  await host.pnpm("install", ["install", "--frozen-lockfile"]);
  await host.assertDuplicates("installed", ["@lezer/common"]);
  await host.proveBuild("without-fix", { split: true });

  await host.setEngine(engine);
  await host.pnpm("upgrade", ["install", "--no-frozen-lockfile"]);
  assert(lockedHighlightCommon(await readLock()) === oldCommon, "the upgrade removed the old @lezer/common from the lock");
  await host.assertDuplicates("upgraded", ["@lezer/common"]);
  await host.proveBuild("upgraded", { reported: ["@lezer/common"] });
  await host.proveDev(["@lezer/common"]);
}

async function proveWide(host, engine, { peerDependencies }) {
  await host.create();
  await host.setEngine(engine);
  // The oldest versions that the engine's peer ranges allow, so every edge stays valid.
  const oldest = name => peerDependencies[name].replace("^", "");
  const oldLanguage = oldest("@codemirror/language");
  const overrides = {
    "@codemirror/lang-css>@codemirror/language": oldLanguage,
    [`@codemirror/language@${oldLanguage}>@codemirror/state`]: oldest("@codemirror/state"),
    "@codemirror/lang-javascript>@codemirror/state": oldest("@codemirror/state"),
    "@codemirror/lang-javascript>@codemirror/view": oldest("@codemirror/view"),
    "@lezer/css>@lezer/highlight": "1.2.3",
    "@lezer/lr>@lezer/common": oldCommon,
  };
  const workspace = await readFile(host.file("pnpm-workspace.yaml"), "utf8");
  await writeFile(host.file("pnpm-workspace.yaml"),
    `${workspace.trimEnd()}\noverrides:\n${Object.entries(overrides).map(([edge, version]) => `  "${edge}": ${version}\n`).join("")}`);
  await host.pnpm("install", ["install", "--no-frozen-lockfile"]);
  const duplicated = ["@codemirror/language", "@codemirror/state", "@codemirror/view", "@lezer/common", "@lezer/highlight"];
  await host.assertDuplicates("installed", duplicated);
  await host.proveBuild("duplicated", { reported: duplicated });
}

async function main() {
  const args = process.argv.slice(2);
  assert(args.every(arg => arg === "--keep"), "usage: node scripts/verify-retained-lezer-lock.mjs [--keep]");
  const scratch = await mkdtemp(path.join(os.tmpdir(), "zudo-sg-retained-lezer-"));
  let browser;
  try {
    const engine = await packEngine(path.join(scratch, "packed"));
    const manifest = await assertTarballShape(engine);
    const engineWithoutFix = await packWithoutFix(engine, path.join(scratch, "without-fix"));
    browser = await launchChromium(chromium);
    const results = await Promise.allSettled([
      proveControl(new Host(scratch, "control", browser), engine),
      proveRetained(new Host(scratch, "retained", browser), engine, engineWithoutFix),
      proveWide(new Host(scratch, "wide", browser), engine, manifest),
    ]);
    const failures = results.flatMap(result => result.status === "rejected" ? [result.reason] : []);
    if (failures.length > 0) throw new AggregateError(failures, failures.map(failure => failure.stack ?? String(failure)).join("\n\n"));
    console.log("PASS: hosts with duplicate CodeMirror or Lezer copies build and highlight with one copy, without pnpm dedupe.");
  } finally {
    await browser?.close();
    if (args.includes("--keep")) console.log(`Hosts and evidence: ${scratch}`);
    else await rm(scratch, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error instanceof Error ? error.stack : String(error)); process.exitCode = 1; });
}
