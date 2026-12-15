import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect } from "@playwright/test";
import { freePort, waitForOk, stopDevServerAndWait } from "./verify-styleguide-install.mjs";

const check = expect.configure({ timeout: 20_000 });
const slugs = ["button", "card", "text-field", "badge", "counter"];
const opts = { animations: "disabled" };
const ui = (doc, slug) => doc.locator('[data-ui="' + slug + '"]').first();
const preview = (page, slug, variant = "Primary") =>
  page.locator('iframe[title="' + slug + " — " + variant + '"]').contentFrame();

async function metrics(locator) {
  await check(locator).toBeVisible();
  return locator.evaluate(async (el) => {
    await document.fonts.ready;
    const css = getComputedStyle(el);
    const { width, height } = el.getBoundingClientRect();
    return {
      text: el.innerText,
      width,
      height,
      color: css.color,
      background: css.backgroundColor,
      font: css.font,
      padding: css.padding,
      radius: css.borderRadius,
      overflowWrap: css.overflowWrap,
      overflow: el.scrollWidth - el.clientWidth,
    };
  });
}

async function counterChecks(page, frame, prefix) {
  const counter = ui(frame, "counter");
  const section = page
    .locator('iframe[title="counter — Primary"]')
    .locator("xpath=ancestor::section[1]");
  const label = section.locator('input[type="text"]');
  const initial = section.locator('input[type="number"]');
  await counter.click();
  await label.fill("Changed");
  await check(counter).toHaveText("Changed: 1");
  await section.getByRole("button", { name: "Reset", exact: true }).click();
  await check(counter).toHaveText("Count: 1");
  await label.fill("Retained");
  const identity = await counter.evaluate(() => window.zudoSgPreview.getSnapshot().identity);
  await section.getByRole("button", { name: "Reset fixture counter" }).click();
  await check(counter).toHaveText("Retained: 0");
  await page.evaluate((id) => {
    document.querySelector("iframe").contentWindow.postMessage(
      {
        ...id,
        v: 1,
        runtimeVersion: 1,
        type: "sg:updateProps",
        sequence: 99999,
        props: { label: "Stale", initial: 0 },
      },
      location.origin,
    );
  }, identity);
  await label.fill("Current");
  await check(counter).toHaveText("Current: 0");
  await initial.fill("-1");
  await check(section.getByRole("alert")).toContainText("Invalid count");
  const diagnostic = frame.locator("[data-sg-runtime-error]");
  await check(diagnostic).toContainText("Invalid count");
  assert.equal(await diagnostic.evaluate((el) => el.scrollWidth - el.clientWidth), 0);
  await check
    .poll(() => diagnostic.evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight))
    .toBe(true);
  await section.screenshot({ ...opts, path: prefix + "-failure.png" });
  await initial.fill("2");
  await check(counter).toHaveText("Current: 2");
  await check(section.getByRole("alert")).toHaveCount(0);
  await counter.click();
  await check(counter).toHaveText("Current: 3");
  const group = page.getByRole("group", { name: "Preview viewport" });
  for (const [name, width] of [
    ["Tablet", 768],
    ["Mobile", 320],
  ]) {
    await group.getByRole("button", { name }).click();
    await check.poll(() => counter.evaluate(() => innerWidth)).toBe(width);
  }
  const long = "Narrow content ".repeat(10).trim();
  await label.fill(long);
  await check(counter).toHaveText(long + ": 3");
  const wrapped = await metrics(counter);
  assert(
    wrapped.height > 60 && wrapped.width <= 320 && wrapped.overflow === 0,
    JSON.stringify(wrapped),
  );
  await counter.screenshot({ ...opts, path: prefix + "-wrapped.png" });
}

async function testField(doc) {
  const input = doc.getByRole("textbox", { name: "Email", exact: true });
  await input.focus();
  await input.press("x");
  await check(input).toBeFocused();
  await check(input).toHaveCSS("outline-width", "3px");
  await check(input).toHaveValue("x");
}

async function compare(page, web, catalog, prefix, scheme) {
  const results = {};
  await page.goto(catalog + "components");
  await check(page.locator("html")).toHaveAttribute("data-theme", scheme);
  const chrome = await page
    .locator("main h1")
    .first()
    .evaluate((el) => {
      const context = document.createElement("canvas").getContext("2d");
      function luminance(color) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (value) => {
          const c = value / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      const bg = luminance(getComputedStyle(document.body).backgroundColor);
      const fg = luminance(getComputedStyle(el).color);
      return { bg, contrast: (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05) };
    });
  assert(chrome.contrast >= 3, JSON.stringify(chrome));
  assert.equal(chrome.bg < 0.5, scheme === "dark");
  results.chrome = chrome;
  for (const slug of slugs) {
    await check(page.locator('a[href$="/components/' + slug + '"]').first()).toBeAttached();
  }
  await page.screenshot({ ...opts, path: prefix + "-index.png" });
  for (const slug of slugs) {
    await page.goto(catalog + "components/" + slug);
    const frame = preview(page, slug);
    const component = ui(frame, slug);
    const website = ui(web, slug);
    await check(frame.locator("html")).toHaveAttribute("data-theme", scheme);
    await check(component).toBeVisible();
    assert.equal(await component.evaluate(() => location.origin), new URL(catalog).origin);
    if (slug === "badge") {
      for (const item of [component, website])
        await check(item).toHaveAttribute("data-theme", scheme);
    }
    if (slug === "card") {
      for (const item of [component, website]) {
        await check(item.getByRole("heading")).toHaveText("Field notes");
        await item.locator("img").evaluate((el) => el.decode());
      }
    }
    const actual = await metrics(component);
    const expected = await metrics(website);
    assert.equal(actual.overflow, 0);
    assert.match(actual.font, /system-ui/);
    // The phone stage may be narrower than the 20rem card or field.
    if (["text-field", "card"].includes(slug) && actual.width !== expected.width) {
      const available = await component.evaluate(() => document.documentElement.clientWidth);
      assert.equal(actual.width, Math.min(320, available));
      assert.equal(expected.width, 320);
      const { width, height, ...appearance } = actual;
      const { width: siteWidth, height: siteHeight, ...siteAppearance } = expected;
      const imageDelta = slug === "card" ? ((siteWidth - width) * 128) / 320 : 0;
      assert(
        Math.abs(height + imageDelta - siteHeight) < 1 ||
          (slug === "card" && height + imageDelta > siteHeight && width < siteWidth),
      );
      assert.deepEqual(appearance, siteAppearance);
    } else {
      assert.deepEqual(actual, expected, slug + " differs from its Astro rendering");
    }
    results[slug] = { actual, expected };
    await website.screenshot({ ...opts, path: prefix + "-" + slug + "-astro.png" });
    await component.screenshot({ ...opts, path: prefix + "-" + slug + "-catalog.png" });
    if (slug === "text-field") {
      await testField(frame);
      await testField(web);
    } else if (slug === "button") {
      await check(component).toHaveText("Contact us");
      await check(component).toBeEnabled();
      await check(web.locator('[data-ui="button"]').nth(1)).toBeDisabled();
      const disabled = page.locator('iframe[title="button — Disabled"]');
      await disabled.scrollIntoViewIfNeeded();
      await check(ui(disabled.contentFrame(), slug)).toBeDisabled();
    } else if (slug === "badge") {
      const other = scheme === "dark" ? "light" : "dark";
      await page
        .getByRole("group", { name: "Preview theme" })
        .getByRole("button", { name: new RegExp(other, "i") })
        .click();
      await check(component).toHaveAttribute("data-theme", other);
      await check(component).not.toHaveCSS("background-color", actual.background);
    } else if (slug === "counter") {
      const source = page.locator('[data-sg-code-region="source"] .cm-content').first();
      await check(source).toContainText("defineStory");
      await check(source.locator(".cm-line span[class]").first()).toBeAttached();
      await page.screenshot({ ...opts, path: prefix + "-detail.png" });
      await website.click();
      await check(website).toHaveText("Count: 1");
      await counterChecks(page, frame, prefix);
    }
  }
  return results;
}

async function verifyAbort(browser, catalog) {
  const page = await browser.newPage();
  const chunk = /\/Counter\.stories-[^/]+\.js$/;
  const { promise: gate, resolve: release } = Promise.withResolvers();
  try {
    await page.route(chunk, async (route) => {
      await gate;
      await route.continue();
    });
    const request = page.waitForRequest(chunk);
    await page.goto(catalog + "frame/?slug=counter&variant=Primary", {
      waitUntil: "domcontentloaded",
    });
    await request;
    await page.evaluate(() => window.zudoSgPreview.dispose());
    const loaded = page.waitForResponse(chunk);
    release();
    await (await loaded).finished();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
    await check(ui(page, "counter")).toHaveCount(0);
    assert.equal(await page.evaluate(() => window.zudoSgPreview.getSnapshot().ready), false);
  } finally {
    release();
    await page.close();
  }
}

export async function verifyProduction({ browser, site, catalog, evidence }) {
  const base = new URL(catalog).pathname;
  await verifyAbort(browser, catalog);
  const html = await (await fetch(site)).text();
  assert.match(html, /data-ui="card"/);
  assert.doesNotMatch(html, /zudo-sg|zudo-doc|zudo-react|vite-plus/);
  for (const width of [1440, 768, 390]) {
    for (const colorScheme of ["light", "dark"]) {
      const prefix = path.join(
        evidence,
        (base === "/" ? "root" : "sub") + "-" + width + "-" + colorScheme,
      );
      const context = await browser.newContext({
        locale: "en-US",
        viewport: { width, height: 900 },
        colorScheme,
        reducedMotion: "reduce",
      });
      const errors = [];
      const web = await context.newPage();
      const page = await context.newPage();
      for (const doc of [page, web]) {
        doc.on("pageerror", (error) => errors.push(error.message));
        doc.on("response", (res) => {
          if (res.status() >= 400 || !res.url().startsWith(doc === page ? catalog : site + "/"))
            errors.push(res.status() + " " + res.url());
        });
      }
      try {
        await web.goto(site);
        const metrics = await compare(page, web, catalog, prefix, colorScheme);
        assert.deepEqual(errors, []);
        await writeFile(
          prefix + ".json",
          JSON.stringify({ width, colorScheme, base, metrics }, null, 2),
        );
        console.log("Matched Astro and catalog components", base, width, colorScheme);
      } catch (error) {
        console.error("Failed comparison", base, width, colorScheme, errors);
        await page.screenshot({ path: prefix + "-unexpected.png" });
        throw error;
      } finally {
        await context.close();
      }
    }
  }
}

async function devServer(project, website, run) {
  const port = await freePort();
  const origin = "http://127.0.0.1:" + port;
  const child = spawn(
    "pnpm",
    website
      ? ["dev:website", "--ignore-lock", "--host", "127.0.0.1", "--port", String(port)]
      : ["dev"],
    {
      cwd: project,
      // The in-process Vite capture build sets NODE_ENV to production.
      env: {
        ...process.env,
        NODE_ENV: "development",
        ZUDO_SG_PORT: String(port),
        ZUDO_SG_BASE: "/",
      },
      detached: true,
      stdio: "inherit",
    },
  );
  try {
    await waitForOk(
      origin + (website ? "/" : "/components"),
      120_000,
      child,
      () => "See dev server output above",
    );
    await run(origin);
  } finally {
    await stopDevServerAndWait(child);
  }
}

async function verifyStoryChanges(catalog, src) {
  const file = path.join(src, "Seasonal.stories.tsx");
  const renamed = path.join(src, "Winter.stories.tsx");
  const story = (slug) =>
    [
      'import { defineStory } from "@takazudo/zudo-sg-react";',
      'import { Counter } from "./Counter";',
      'export default defineStory({title: "Seasonal", component: Counter, slug: "' + slug + '"});',
      'export const Primary = {props: {initial: 0, label: "Seasonal"}};',
    ].join("\n");
  const routes = expect.configure({ timeout: 120_000 });
  const index = async (slug) => {
    const response = await fetch(catalog + "/components");
    if (!response.ok) return undefined;
    return (await response.text()).includes("/components/" + slug);
  };
  await writeFile(file, story("seasonal"), { flag: "wx" });
  try {
    await routes.poll(() => index("seasonal")).toBe(true);
    const status = async () => {
      const res = await fetch(catalog + "/components/seasonal");
      await res.body?.cancel();
      return res.status;
    };
    await routes.poll(status).toBe(200);
    await rename(file, renamed);
    await writeFile(renamed, story("winter"));
    await routes.poll(() => index("winter")).toBe(true);
    await routes.poll(() => index("seasonal")).toBe(false);
    await routes.poll(status).toBe(404);
  } finally {
    for (const name of [file, renamed]) {
      await unlink(name).catch((error) => {
        if (error.code !== "ENOENT") throw error;
      });
    }
  }
  await routes.poll(() => index("winter")).toBe(false);
}

export async function verifyDev({ browser, project, evidence }) {
  const src = path.join(project, "packages/ui/src");
  const component = path.join(src, "Counter.tsx");
  const css = path.join(src, "controls.module.css");
  const original = await readFile(component, "utf8");
  const stylesheet = await readFile(css, "utf8");
  await devServer(project, true, (site) =>
    devServer(project, false, async (catalog) => {
      const web = await browser.newPage();
      const page = await browser.newPage();
      const errors = [];
      for (const doc of [page, web]) doc.on("pageerror", (error) => errors.push(error.message));
      try {
        await web.goto(site);
        await check(web.locator('astro-island:not([ssr]) [data-ui="counter"]')).toBeVisible();
        await page.goto(catalog + "/components/counter");
        const frame = preview(page, "counter");
        const counters = [ui(web, "counter"), ui(frame, "counter")];
        await check
          .poll(() =>
            counters[1].evaluate(() => {
              const snapshot = window.zudoSgPreview.getSnapshot();
              return snapshot.ready && !snapshot.identity.sessionId.startsWith("standalone-");
            }),
          )
          .toBe(true);
        for (const counter of counters) {
          await check(counter).toHaveText("Count: 0");
          await counter.click();
          await check(counter).toHaveText("Count: 1");
        }
        await writeFile(css, stylesheet + "\n.button { border-radius: 19px; }\n");
        for (const counter of counters) {
          await check(counter).toHaveCSS("border-radius", "19px");
          await check(counter).toHaveText("Count: 1");
        }
        await writeFile(component, original.replace("{label}:", "Edited {label}:"));
        for (const counter of counters) await check(counter).toHaveText(/^Edited Count:/);
        await counters[0].screenshot({ ...opts, path: path.join(evidence, "hmr-astro.png") });
        await counters[1].screenshot({ ...opts, path: path.join(evidence, "hmr-catalog.png") });
        assert.deepEqual(errors, []);
        await verifyStoryChanges(catalog, src);
      } catch (error) {
        console.error("Dev browser errors", errors);
        throw error;
      } finally {
        await page.close();
        await web.close();
        await writeFile(css, stylesheet);
        await writeFile(component, original);
      }
    }),
  );
}
