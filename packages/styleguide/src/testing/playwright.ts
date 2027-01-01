// Node-only entry point. Use the consumer's Playwright Test singleton and page fixture.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type FrameLocator, type Page, type TestInfo } from "@playwright/test";
import { componentHref, DEFAULT_SG_ROUTES } from "../sg-routes.js";
import { withBaseUrl } from "../host-paths.js";
import { buildPreviewSrc } from "../preview/variant-frame-config.js";
import { checkFrameBuild, readFrameBuild } from "./frame-build.js";
import { caseTag, isBuildId, parseCases, type ComponentCase } from "./index.js";

export interface StoryFixture {
  frame: FrameLocator;
  controls: { set(label: string, value: string | number | boolean): Promise<void> };
  reset(): Promise<void>;
}
type Callback = (fixtures: { story: StoryFixture; page: Page }, info: TestInfo) => Promise<void>;

export function createSgTest({ componentsSlug = DEFAULT_SG_ROUTES.componentsSlug } = {}) {
  const cases = parseCases(JSON.parse(readFileSync("component-tests.json", "utf8")));
  const digest = createHash("sha256").update(JSON.stringify(cases)).digest("hex");
  const registered = new Set<string>();
  return function register(caseId: string, callback: Callback): void {
    const row = cases.find(c => c.caseId === caseId);
    if (!row || registered.has(caseId)) throw new Error(`Unknown or duplicate component test: ${caseId}`);
    registered.add(caseId);
    test(`${caseId} — ${row.title}`, { tag: caseTag(caseId) }, async ({ page, baseURL }, info) => {
      if (!baseURL) throw new Error("Set Playwright baseURL to the SG root, including the site base");
      const path = withBaseUrl(new URL(baseURL).pathname, componentHref({ componentsSlug }, row.slug));
      const response = await page.goto(path);
      if (!response?.ok()) throw new Error(`Cannot open ${path}: ${response?.status()}`);
      const host = page.locator("[data-sg-build]");
      await expect(host).toHaveAttribute("data-sg-digest", digest);
      const buildId = await host.getAttribute("data-sg-build");
      if (!isBuildId(buildId)) throw new Error("Missing SG build identity");
      const externalBuildId = await host.getAttribute("data-sg-external-build");
      const runtime = await host.getAttribute("data-sg-runtime");
      const preview = await host.getAttribute("data-sg-preview");
      if (!preview || (runtime !== "native" && runtime !== "external-v1")) throw new Error("Unsupported SG preview");
      const { story, ready } = bindStory(page, row, preview, runtime, buildId, externalBuildId);
      await ready();
      try {
        await callback({ story, page }, info);
      } finally {
        // A reset or navigation may replace the document. Attribute even a
        // failing assertion to this build only after rechecking the fixture.
        await expect(host).toHaveAttribute("data-sg-build", buildId);
        await ready();
        info.annotations.push({ type: "sg-build", description: JSON.stringify({ buildId, digest }) });
      }
    });
  };
}

let defaultTest: ReturnType<typeof createSgTest> | undefined;
export function sgTest(caseId: string, callback: Callback): void {
  (defaultTest ??= createSgTest())(caseId, callback);
}

function bindStory(
  page: Page, row: ComponentCase, preview: string, runtime: "native" | "external-v1",
  buildId: string, externalBuildId: string | null,
) {
  const src = buildPreviewSrc(preview, row.slug, row.variant);
  const iframe = page.locator(`iframe[src=${JSON.stringify(src)}]`);
  const frame = iframe.contentFrame();
  const section = iframe.locator("xpath=ancestor::section[1]");
  const expected = new URL(src, page.url());
  const ready = async () => {
    await iframe.scrollIntoViewIfNeeded();
    await expect(iframe).toHaveAttribute("data-sg-slug", row.slug);
    await expect(iframe).toHaveAttribute("data-sg-variant", row.variant);
    await expect(iframe).toHaveAttribute("data-sg-state", /^(ready|error)$/);
    if (await iframe.getAttribute("data-sg-state") !== "ready") throw new Error(`Preview failed: ${row.caseId}`);
    const document = frame.locator(runtime === "native" ? "html[data-sg-mounted][data-sg-preview-hydrated]" : "html[data-sg-mounted]");
    const root = runtime === "native" ? "[data-sg-variant-root]" : "body";
    await expect(frame.locator(`${root} :is(input,select,textarea,button,a[href],[role=button],[contenteditable=true],[tabindex]):visible`).first()).toBeVisible();
    const mounted = await document.evaluate(readFrameBuild);
    checkFrameBuild(runtime, buildId, externalBuildId, mounted);
    const actual = new URL(mounted.url);
    if (actual.origin !== expected.origin || actual.pathname.replace(/\/$/, "") !== expected.pathname.replace(/\/$/, "") ||
        actual.search !== expected.search) throw new Error(`Unexpected preview URL: ${row.caseId}`);
  };
  const expand = async () => {
    const toggle = section.getByRole("button", { name: "Controls", exact: true });
    if (await toggle.count() && await toggle.getAttribute("aria-expanded") === "false") await toggle.click();
  };
  const story: StoryFixture = {
    frame,
    controls: {
      async set(label, value) {
        await expand();
        const field = section.locator("label").filter({ has: page.getByText(label, { exact: true }) }).locator("input, select");
        const type = await field.evaluate(el => (el as HTMLInputElement).type);
        if (type === "checkbox") {
          if (typeof value !== "boolean") throw new Error(`Expected boolean for ${label}`);
          await field.setChecked(value);
        } else if (type === "select-one") await field.selectOption(String(value));
        else await field.fill(String(value));
      },
    },
    async reset() {
      await expand();
      const reset = section.getByRole("button", { name: "Reset", exact: true });
      if (await reset.count()) await reset.click();
      if (runtime === "external-v1") {
        await section.getByRole("button", { name: `Reset fixture ${row.slug}`, exact: true }).click();
      } else {
        await iframe.evaluate((el: HTMLIFrameElement) => new Promise<void>(resolve => {
          el.addEventListener("load", () => resolve(), { once: true });
          el.contentWindow!.location.reload();
        }));
      }
      await ready();
    },
  };
  return { story, ready };
}
