// Disposable catalog-size proof for shared SVG sprites (#1128).
//
// Writes 162 story modules into a temporary copy of fixtures/engine-host.
// Every tile inlines the same `logo` symbol. The path data is
// `M0 0h1v1z ` repeated 15,872 times, built with `String.prototype.repeat`
// inside the story so this generator stays small and nothing it writes is
// committed. Exactly six tiles reference `#logo`. The other 156 carry a
// visible rectangle beside the unused sprite.
//
// The engine should emit exactly six logo `<symbol>` definitions in
// dist/components/index.html. Compared with inlining the sprite into all
// 162 tiles, that is 156 path payloads removed.
//
// Pass an already-installed engine-host (node_modules present) to reuse its
// dependencies. Pass `--tarball` to install a specific engine pack instead,
// which is how the before/after measurement compares two revisions.

import { spawn } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { launchChromium, startBuiltHost } from "./verify-styleguide-install-browser.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const fixtureRoot = path.join(root, "fixtures/engine-host");

export const SPRITE_TILE_COUNT = 162;
export const SPRITE_REFERENCED_COUNT = 6;
export const SPRITE_PATH_UNIT = "M0 0h1v1z ";
export const SPRITE_PATH_REPEATS = 15872;

export function spritePathPayload() {
  return SPRITE_PATH_UNIT.repeat(SPRITE_PATH_REPEATS);
}

function fail(message) {
  throw new Error(`[sprite catalog proof] ${message}`);
}

function assert(condition, message) {
  if (!condition) fail(message);
}

function run(command, commandArgs, cwd) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, commandArgs, { cwd, env: process.env, stdio: "inherit" });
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

/** One small story file. The repeated path is expanded when the story loads. */
export function spriteStorySource(index) {
  const n = String(index).padStart(3, "0");
  const referenced = index < SPRITE_REFERENCED_COUNT;
  const visible = referenced
    ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><use href="#logo" width="24" height="24"/></svg>'
    : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect data-sprite-swatch="" width="24" height="24"/></svg>';
  return `import type { Child } from "@takazudo/zfb/zudo-react";
import type { Story, StoryMeta } from "@takazudo/zudo-sg/stories";

const PATH = ${JSON.stringify(SPRITE_PATH_UNIT)}.repeat(${SPRITE_PATH_REPEATS});
const SPRITE = \`<svg xmlns="http://www.w3.org/2000/svg"><symbol id="logo" viewBox="0 0 1 1"><path d="\${PATH}"/></symbol></svg>\`;

const meta: StoryMeta = {
  title: ${JSON.stringify(`Sprite ${n}`)},
  category: "Layout",
  description: "",
  usage: "",
};
export default meta;

export const Primary: Story = {
  name: "Primary",
  render: (): Child => <div rawHtml={SPRITE + ${JSON.stringify(visible)}} />,
};
`;
}

export async function writeSpriteStories(uiDir) {
  await rm(uiDir, { recursive: true, force: true });
  await mkdir(uiDir, { recursive: true });
  for (let index = 0; index < SPRITE_TILE_COUNT; index += 1) {
    const n = String(index).padStart(3, "0");
    const dir = path.join(uiDir, `sprite-${n}`);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, `sprite-${n}.stories.tsx`), spriteStorySource(index));
  }
}

export function measureSpriteCatalog(html) {
  // HTML serializers drop the trailing space of a quoted attribute value, so
  // the emitted path is the repeated unit with that final space removed.
  const payload = spritePathPayload().trimEnd();
  let pathPayloads = 0;
  let from = 0;
  while (from <= html.length) {
    const at = html.indexOf(payload, from);
    if (at === -1) break;
    pathPayloads += 1;
    from = at + payload.length;
  }
  const logoSymbols = [
    ...html.matchAll(/<symbol\b[^>]*\sid=(?:"[^"]*logo[^"]*"|'[^']*logo[^']*'|[^\s>]*logo[^\s>]*)/gi),
  ].length;
  return {
    bytes: Buffer.byteLength(html),
    pathPayloads,
    logoSymbols,
  };
}

/**
 * The current engine must keep exactly the six referenced logos. That is
 * 156 fewer copies of the path payload than a catalog that inlines the
 * sprite into every tile.
 */
export function assertPrunedSpriteCatalog(html) {
  const measured = measureSpriteCatalog(html);
  const payloadBytes = Buffer.byteLength(spritePathPayload());
  assert(
    measured.logoSymbols === SPRITE_REFERENCED_COUNT,
    `expected ${SPRITE_REFERENCED_COUNT} logo <symbol> definitions, found ${measured.logoSymbols}`,
  );
  assert(
    measured.pathPayloads === SPRITE_REFERENCED_COUNT,
    `expected ${SPRITE_REFERENCED_COUNT} logo path payloads, found ${measured.pathPayloads}`,
  );
  const removedPayloads = SPRITE_TILE_COUNT - measured.pathPayloads;
  assert(
    removedPayloads >= SPRITE_TILE_COUNT - SPRITE_REFERENCED_COUNT,
    `expected at least ${SPRITE_TILE_COUNT - SPRITE_REFERENCED_COUNT} path payloads removed, removed ${removedPayloads}`,
  );
  const fullInlineBytes = SPRITE_TILE_COUNT * payloadBytes;
  assert(
    measured.bytes < fullInlineBytes,
    `catalog is ${measured.bytes} bytes, which is not smaller than ${SPRITE_TILE_COUNT} inlined payloads (${fullInlineBytes})`,
  );
  return measured;
}

async function copyFixture(dest) {
  await cp(fixtureRoot, dest, {
    recursive: true,
    filter: (source) => {
      const base = path.basename(source);
      return base !== "node_modules" && base !== "dist" && base !== ".zfb-build" && base !== ".tarball";
    },
  });
}

async function assertIconsDraw(distDir) {
  const { chromium } = await import("@playwright/test");
  const server = await startBuiltHost(path.join(distDir, "dist"), "/styleguide/");
  const browser = await launchChromium(chromium);
  try {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    const response = await page.goto(`${server.origin}/styleguide/components`, {
      waitUntil: "load",
    });
    assert(response?.ok(), `catalog page failed: ${response?.status()}`);
    const report = await page.evaluate(() => {
      const thumbs = [...document.querySelectorAll(".sg-thumb")];
      const uses = [...document.querySelectorAll(".sg-thumb use")];
      const swatches = [...document.querySelectorAll("[data-sprite-swatch]")];
      const broken = [];
      for (const use of uses) {
        const href = use.getAttribute("href") || "";
        const id = href.startsWith("#") ? href.slice(1) : "";
        const thumb = use.closest(".sg-thumb");
        const symbol = id && thumb ? thumb.querySelector(`[id="${id}"]`) : null;
        const svg = use.ownerSVGElement;
        const box = svg?.getBoundingClientRect() ?? { width: 0, height: 0 };
        const painted = Boolean(symbol) && box.width > 0 && box.height > 0;
        if (!painted) broken.push({ href, hasSymbol: Boolean(symbol), width: box.width, height: box.height });
      }
      return {
        thumbs: thumbs.length,
        uses: uses.length,
        swatches: swatches.length,
        emptyThumbs: thumbs.filter((thumb) => thumb.querySelector(".sg-thumb-note") || !thumb.querySelector(".sg-thumb-inner")?.innerHTML).length,
        broken,
      };
    });
    assert(report.thumbs === SPRITE_TILE_COUNT, `expected ${SPRITE_TILE_COUNT} tiles without JavaScript, found ${report.thumbs}`);
    assert(report.uses === SPRITE_REFERENCED_COUNT, `expected ${SPRITE_REFERENCED_COUNT} rendered <use> icons, found ${report.uses}`);
    assert(
      report.swatches === SPRITE_TILE_COUNT - SPRITE_REFERENCED_COUNT,
      `expected ${SPRITE_TILE_COUNT - SPRITE_REFERENCED_COUNT} visible swatches, found ${report.swatches}`,
    );
    assert(report.emptyThumbs === 0, `${report.emptyThumbs} tiles rendered empty with JavaScript disabled`);
    assert(report.broken.length === 0, `icons did not draw: ${JSON.stringify(report.broken)}`);
    console.log(
      `sprite catalog browser: ${report.thumbs} tiles, ${report.uses} painted icons, JavaScript disabled`,
    );
  } finally {
    await browser.close();
    await server.close();
  }
}

/**
 * Build the 162-tile catalog in `dest` and return the measurement.
 * `dest` must already be an engine-host with dependencies installed.
 */
export async function buildSpriteCatalog(dest) {
  await writeSpriteStories(path.join(dest, "ui"));
  const bin = path.join(dest, "node_modules/.bin");
  console.log(`sprite catalog: gen-registry + zfb build in ${dest}`);
  await run(path.join(bin, "zudo-sg"), ["gen-registry"], dest);
  await run(path.join(bin, "zfb"), ["build"], dest);
  const html = await readFile(path.join(dest, "dist/components/index.html"));
  const text = html.toString("utf8");
  const measured = measureSpriteCatalog(text);
  console.log(
    `sprite catalog dist/components/index.html: ${measured.bytes} bytes, ${measured.logoSymbols} logo symbols, ${measured.pathPayloads} path payloads`,
  );
  return { html: text, measured, dest };
}

/**
 * Prove the packed engine currently installed in `installedHostDir`.
 * The generated stories and the build live in a temp directory.
 */
export async function proveSpriteCatalog(installedHostDir) {
  const dest = await mkdtemp(path.join(os.tmpdir(), "zudo-sg-sprite-catalog-"));
  try {
    await copyFixture(dest);
    await symlink(path.join(installedHostDir, "node_modules"), path.join(dest, "node_modules"));
    const built = await buildSpriteCatalog(dest);
    const measured = assertPrunedSpriteCatalog(built.html);
    await assertIconsDraw(dest);
    return measured;
  } finally {
    if (!process.argv.includes("--keep") && !process.env.ZUDO_SG_VERIFY_KEEP) {
      await rm(dest, { recursive: true, force: true });
    } else {
      console.log(`--keep: left sprite catalog at ${dest}`);
    }
  }
}

async function proveFromTarball(tarballPath, { expectPruned }) {
  const dest = await mkdtemp(path.join(os.tmpdir(), "zudo-sg-sprite-catalog-"));
  const keep = process.argv.includes("--keep") || Boolean(process.env.ZUDO_SG_VERIFY_KEEP);
  try {
    await copyFixture(dest);
    await mkdir(path.join(dest, ".tarball"), { recursive: true });
    await cp(tarballPath, path.join(dest, ".tarball", "zudo-sg-engine.tgz"));
    console.log(`sprite catalog: installing ${tarballPath}`);
    await run("corepack", ["pnpm", "install"], dest);
    const built = await buildSpriteCatalog(dest);
    const measured = expectPruned ? assertPrunedSpriteCatalog(built.html) : built.measured;
    if (expectPruned) await assertIconsDraw(dest);
    return measured;
  } finally {
    if (!keep) await rm(dest, { recursive: true, force: true });
    else console.log(`--keep: left sprite catalog at ${dest}`);
  }
}

async function main() {
  const tarballFlag = process.argv.indexOf("--tarball");
  if (tarballFlag !== -1) {
    const tarballPath = path.resolve(process.argv[tarballFlag + 1] ?? "");
    const labelFlag = process.argv.indexOf("--label");
    const label = labelFlag === -1 ? "tarball" : process.argv[labelFlag + 1];
    const measured = await proveFromTarball(tarballPath, {
      expectPruned: process.argv.includes("--expect-pruned"),
    });
    console.log(
      `SPRITE_CATALOG ${label} bytes=${measured.bytes} logoSymbols=${measured.logoSymbols} pathPayloads=${measured.pathPayloads}`,
    );
    return;
  }
  const hostFlag = process.argv.indexOf("--installed-host");
  if (hostFlag === -1) fail("pass --tarball <pack> or --installed-host <dir>");
  const measured = await proveSpriteCatalog(path.resolve(process.argv[hostFlag + 1] ?? ""));
  console.log(
    `SPRITE_CATALOG installed bytes=${measured.bytes} logoSymbols=${measured.logoSymbols} pathPayloads=${measured.pathPayloads}`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
