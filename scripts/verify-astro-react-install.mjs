// Prove the actual initializer and tarballs together, outside the repository.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import {
  access,
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  realpath,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { appendHoldZfb10PeerOverrides, run, runCapture } from "./verify-styleguide-install.mjs";
import { launchChromium, startBuiltHost } from "./verify-styleguide-install-browser.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const scratch = await mkdtemp(path.join(tmpdir(), "astro-zudo-sg-"));
process.env.ASTRO_TELEMETRY_DISABLED = "1";
process.env.XDG_CONFIG_HOME = path.join(scratch, "config");
const project = path.join(scratch, "demo");
const catalog = path.join(project, "apps/styleguide");
const website = path.join(project, "apps/website");
const evidence = path.join(scratch, "artifacts");
const keep = process.argv.includes("--keep") || process.env.ZUDO_SG_VERIFY_KEEP;
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const packages = ["@takazudo/zudo-sg", "@takazudo/zudo-sg-react", "@takazudo/zudo-sg-vite"];
const pnpm = (cwd, ...args) => run("pnpm", args, cwd);

async function pack(name) {
  const destination = path.join(scratch, name);
  await mkdir(destination, { recursive: true });
  await runCapture("pnpm", ["--filter", name, "pack", "--pack-destination", destination], repo);
  const files = (await readdir(destination)).filter((file) => file.endsWith(".tgz"));
  assert.equal(files.length, 1, "Expected a single archive for " + name);
  return path.join(destination, files[0]);
}

async function scaffold() {
  await pnpm(repo, "ensure:styleguide-build");
  for (const name of [...packages.slice(1), "create-zudo-sg"]) {
    await pnpm(repo, "--filter", name, "build");
  }
  await run("tar", ["-xzf", await pack("create-zudo-sg")], scratch);
  const cli = path.join(scratch, "package/bin/create-zudo-sg.js");
  await run(
    process.execPath,
    [cli, "demo", "--template", "astro-react", "--yes", "--no-install"],
    scratch,
  );
  const tarballs = new Map();
  for (const name of packages) tarballs.set(name, await pack(name));
  for (const [dir, field, names] of [
    [catalog, "dependencies", packages],
    [path.join(project, "packages/ui"), "devDependencies", packages.slice(0, 2)],
  ]) {
    const file = path.join(dir, "package.json");
    const manifest = await readJson(file);
    for (const name of names) {
      assert.match(
        manifest[field][name],
        /^\^?\d+\.\d+\.\d+$/,
        name + " must have a published-style range",
      );
      manifest[field][name] = "file:" + path.relative(dir, tarballs.get(name));
    }
    await writeFile(file, JSON.stringify(manifest, null, 2) + "\n");
  }
  await appendHoldZfb10PeerOverrides(path.join(project, "pnpm-workspace.yaml"));
  await pnpm(project, "install", "--no-frozen-lockfile", "--strict-peer-dependencies");
  const modules = await realpath(path.join(project, "node_modules"));
  const versions = {};
  for (const [dir, names] of [
    [catalog, [...packages, "vite", "react", "react-dom", "@takazudo/zfb"]],
    [website, ["astro", "@astrojs/react", "react", "react-dom"]],
  ]) {
    for (const name of names) {
      const file = await realpath(path.join(dir, "node_modules", name, "package.json"));
      assert(file.startsWith(modules + path.sep), name + " escaped the generated workspace");
      const manifest = await readJson(file);
      versions[name] = manifest.version;
      if (name === packages[0]) {
        for (const forbidden of ["react", "react-dom", "vite-plus"]) {
          assert(!manifest.dependencies?.[forbidden], "Engine runtime depends on " + forbidden);
        }
      }
    }
  }
  console.log("Installed versions", versions);
  await writeFile(path.join(evidence, "versions.json"), JSON.stringify(versions, null, 2));
  const production = await runCapture(
    "pnpm",
    ["list", "--prod", "--depth", "Infinity", "--json"],
    website,
  );
  assert.doesNotMatch(production, /@takazudo\/(?:zudo-|zfb)|vite-plus/);
  await pnpm(project, "check");
}

function build(base) {
  return new Promise((resolve, reject) => {
    const command = base === "/" ? "build" : "build:catalog";
    const child = spawn("pnpm", [command], {
      stdio: "inherit",
      cwd: project,
      env: { ...process.env, ZUDO_SG_BASE: base },
    });
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(command + " failed with " + code)),
    );
  });
}

async function verifyCaptures(browser, base) {
  const require = createRequire(path.join(catalog, "package.json"));
  const installed = (name) => import(pathToFileURL(require.resolve(name)));
  const { discoverStories, buildCatalog } = await installed("@takazudo/zudo-sg-vite");
  const api = await installed("@takazudo/zudo-sg/registry/external-catalog-node");
  const options = {
    root: project,
    stories: "packages/ui/src/**/*.stories.tsx",
    catalogRoot: catalog,
    base,
    styles: ["packages/ui/src/tokens.css", "apps/styleguide/src/styles/runtime.css"],
  };
  const size = { width: 640, height: 400 };
  const outputs = discoverStories({ ...options, capture: size });
  const manifest = api.validateExternalCatalogOutputs(outputs);
  assert.equal(manifest.length, 6);
  const assetRoot = path.join(catalog, "dist");
  const receipts = path.join(evidence, base === "/" ? "root" : "sub");
  await mkdir(receipts);
  const assets = { manifest, projectRoot: project, assetRoot };
  const page = await browser.newPage();
  try {
    const captures = await buildCatalog({
      ...options,
      capture: {
        ...size,
        page: {
          goto: (url) => page.goto(url),
          setViewportSize: (size) => page.setViewportSize(size),
          whenStable: async () => {
            await page.waitForFunction(() => window.zudoSgPreview?.getSnapshot().ready);
            return page.evaluate(() => window.zudoSgPreview.whenStable());
          },
          getSnapshot: () => page.evaluate(() => window.zudoSgPreview.getSnapshot()),
          screenshot: (options) => page.screenshot(options),
        },
      },
    });
    assert.equal(captures.length, manifest.length);
    api.validateExternalCatalogAssets({ ...assets, captures });
    const index = await readFile(path.join(assetRoot, "components/index.html"), "utf8");
    for (const { slug } of outputs.descriptors) {
      assert(
        index.includes(base + "frame/captures/" + slug + "/Primary.png"),
        slug + " has no thumbnail",
      );
    }
    await cp(path.join(assetRoot, "frame/captures"), path.join(receipts, "frame/captures"), {
      recursive: true,
    });
    await writeFile(path.join(receipts, "captures.json"), JSON.stringify(captures, null, 2));
  } finally {
    await page.close();
  }
}

let browser;
try {
  console.log("Packed Astro project", project);
  await mkdir(evidence);
  const sha = (await runCapture("git", ["rev-parse", "HEAD"], repo)).trim();
  await writeFile(path.join(evidence, "revision.txt"), sha + "\n");
  await scaffold();
  browser = await launchChromium(chromium);
  const { verifyProduction, verifyDev } = await import("./verify-astro-react-browser.mjs");
  for (const base of ["/", "/styleguide/"]) {
    await build(base);
    await access(path.join(catalog, "dist/frame/index.html"));
    const site = await startBuiltHost(path.join(website, "dist"), "/");
    try {
      const sg = await startBuiltHost(path.join(catalog, "dist"), base);
      try {
        await verifyProduction({ browser, site: site.origin, catalog: sg.origin + base, evidence });
      } finally {
        await sg.close();
      }
    } finally {
      await site.close();
    }
    await verifyCaptures(browser, base);
  }
  await verifyDev({ browser, project, evidence });
  console.log("PASS: packed Astro + React catalog");
} finally {
  await browser?.close();
  if (keep) console.log("Retained Astro project and evidence", scratch);
  else await rm(scratch, { recursive: true, force: true });
}
