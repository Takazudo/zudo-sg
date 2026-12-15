// Opt in via ZUDO_SG_VISUALS=1 pnpm verify:react-descriptor-host-install --keep.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
import { startBuiltHost } from "./verify-styleguide-install-browser.mjs";
import { runCapture } from "./verify-styleguide-install.mjs";

export async function captureCatalogVisuals(browser, host, base, dist = path.join(host, "dist")) {
  const evidence = path.join(host, "artifacts/visuals", base === "/" ? "root" : "sub");
  await mkdir(evidence, { recursive: true });
  const report = {
    sha: (await runCapture("git", ["rev-parse", "HEAD"], process.cwd())).trim(),
    browser: browser.version(),
    cases: [],
  };

  async function capture(origin, base, width, colorScheme) {
    const page = await browser.newPage({
      locale: "en-US",
      viewport: { width, height: 900 },
      colorScheme,
      reducedMotion: "reduce",
    });
    const prefix = path.join(evidence, width + "-" + colorScheme);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(origin + base + "components");
      await expect(page.locator('img[src$="/captures/Default.png"]')).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      await page.screenshot({ path: prefix + "-index.png", animations: "disabled" });
      await page.goto(origin + base + "components/react-laboratory");
      const iframe = page.locator('iframe[title="react-laboratory — Default"]');
      await iframe.scrollIntoViewIfNeeded();
      const frame = iframe.contentFrame();
      await expect(frame.locator("html")).toHaveAttribute("data-theme", colorScheme);
      await expect(frame.locator("[data-counter]")).toHaveText("Count: 0");
      await expect(
        page.locator('[data-sg-code-region="source"] .cm-line span[class]').first(),
      ).toBeAttached();
      const measurements = await frame.locator("[data-fixture-label]").evaluate((el) => {
        const style = getComputedStyle(el);
        const { width, height } = el.getBoundingClientRect();
        return {
          width,
          height,
          color: style.color,
          padding: style.padding,
          font: style.font,
          background: getComputedStyle(document.body).backgroundColor,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      assert.equal(measurements.color, "rgb(20, 80, 150)");
      assert.equal(
        measurements.background,
        colorScheme === "light" ? "rgb(255, 255, 255)" : "rgb(24, 32, 42)",
      );
      await page.screenshot({ path: prefix + "-detail.png", animations: "disabled" });
      await frame.locator("[data-counter]").click();
      await expect(frame.locator("[data-counter]")).toHaveText("Count: 1");
      assert.deepEqual(errors, []);
      report.cases.push({ base, width, colorScheme, measurements });
    } finally {
      await page.close();
    }
  }
  const server = await startBuiltHost(dist, base);
  try {
    for (const width of [1440, 768, 390]) {
      for (const scheme of ["light", "dark"]) await capture(server.origin, base, width, scheme);
    }
    await writeFile(path.join(evidence, "report.json"), JSON.stringify(report, null, 2));
    console.log("Catalog visual evidence", evidence);
  } finally {
    await server.close();
  }
}
