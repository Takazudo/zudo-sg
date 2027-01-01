import { randomUUID } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import { assertForeignPackage, copyFixtureDir, packEngine, run } from "../verify-styleguide-install.mjs";
import { launchChromium, startBuiltHost } from "../verify-styleguide-install-browser.mjs";
import { captureReactHost } from "./react-host-captures.mjs";

// Opt in on disposable copies only. The starter and the ordinary install proofs
// continue to exercise the unconfigured engine without a Playwright peer.
export async function runPackedSuite(name, args, output, discover) {
  const host = await mkdtemp(join(tmpdir(), "sg-component-"));
  const pnpm = (...argv) => run("pnpm", argv, host);
  const file = path => join(host, path);
  const json = async path => JSON.parse(await readFile(file(path), "utf8"));
  try {
    await copyFixtureDir(join("fixtures", name), host);
    await cp(join("component-hosts", name), host, { recursive: true });
    await cp("component-hosts/playwright.components.config.ts", file("playwright.components.config.ts"));
    const manifest = await json("package.json");
    manifest.devDependencies["@playwright/test"] = createRequire(import.meta.url)("@playwright/test/package.json").version;
    await writeFile(file("package.json"), JSON.stringify(manifest));
    await mkdir(file(".tarball"), { recursive: true });
    await cp(await packEngine(file(".packed")), file(".tarball/zudo-sg-engine.tgz"));
    await pnpm("install", "--no-frozen-lockfile");
    await assertForeignPackage(host);
    const react = name === "react-descriptor-host";
    const config = file("zudo-sg.config.mjs");
    await cp(config, file("original.config.mjs"));
    const testing = react ? { externalBuildId: randomUUID() } : true;
    const routes = react ? {} : { componentsSlug: "/examples/[slug]" };
    await writeFile(config, `import original from "./original.config.mjs";
export default { ...original, testing: ${JSON.stringify(testing)}, routes: ${JSON.stringify(routes)} };
`);
    if (react) {
      await pnpm("run", "preview:build");
      const require = createRequire(file("package.json"));
      const helper = await import(pathToFileURL(require.resolve("@takazudo/zudo-sg/registry/external-catalog-node")));
      const browser = await launchChromium(chromium);
      try { await captureReactHost(host, browser, helper, await json("artifacts/catalog.json")); }
      finally { await browser.close(); }
    } else await pnpm("exec", "zudo-sg", "gen-registry");
    await pnpm("exec", "zudo-sg", "gen-token-manifest");
    await writeFile(file("tsconfig.components.json"), JSON.stringify({
      extends: "./tsconfig.json", include: ["cases.component.ts", "playwright.components.config.ts"],
    }));
    await pnpm("exec", "tsc", "--noEmit", "-p", "tsconfig.components.json");
    await pnpm("run", "build");
    discover(host);
    const server = await startBuiltHost(file("dist"), "/styleguide/");
    try {
      process.env.SG_COMPONENT_BASE = server.origin + "/styleguide/";
      await pnpm("exec", "playwright", "test", "-c", "playwright.components.config.ts", ...args);
    } finally {
      delete process.env.SG_COMPONENT_BASE;
      await server.close();
      await cp(file("component-report/results.json"), output);
    }
  } finally { await rm(host, { recursive: true, force: true }); }
}
