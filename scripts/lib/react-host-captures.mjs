import { writeFile } from "node:fs/promises";
import path from "node:path";
import { assert } from "../verify-styleguide-install.mjs";
import { startBuiltHost } from "../verify-styleguide-install-browser.mjs";

export async function captureReactHost(host, browser, helper, outputs) {
  const captureServer = await startBuiltHost(path.join(host, "public"), "/styleguide/");
  const capturePage = await browser.newPage();
  capturePage.setDefaultTimeout(20_000);
  const captureErrors = [];
  capturePage.on('pageerror', error => captureErrors.push(error.message));
  capturePage.on('console', message => { if (message.type() === 'error') captureErrors.push(message.text()); });
  capturePage.on('requestfailed', request => captureErrors.push(`Capture request failed: ${request.url()}: ${request.failure()?.errorText}`));
  capturePage.on('response', response => { if (response.status() >= 400) captureErrors.push(`Capture HTTP ${response.status()}: ${response.url()}`); });
  let captures;
  try {
    captures = await helper.captureExternalCatalogImages({ manifest: outputs.manifest, projectRoot: host, assetRoot: path.join(host, "public"), origin: captureServer.origin, base: "/styleguide/", previewUrl: "/frame/", page: {
      goto: url => capturePage.goto(url), setViewportSize: size => capturePage.setViewportSize(size),
      whenStable: async () => { await capturePage.waitForFunction(() => window.fixture?.runtime.getSnapshot().ready); return capturePage.evaluate(() => window.fixture.runtime.whenStable()); },
      getSnapshot: () => capturePage.evaluate(() => window.fixture.runtime.getSnapshot()), screenshot: options => capturePage.screenshot(options),
    } });
  } finally { await capturePage.close(); await captureServer.close(); }
  assert(captureErrors.length === 0, `Capture browser errors: ${captureErrors.join("; ")}`);
  await writeFile(path.join(host, "artifacts/captures.json"), JSON.stringify(captures, null, 2));
  return captures;
}
