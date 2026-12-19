import { expect, test } from "@playwright/test";

const collection = "/collections/icons/";
const adopted = [
  ["search", "⌕", "site-header", "desktop header"],
  ["disclosure", "›", "site-nav", "child links"],
  ["close-menu", "×", "site-nav", "mobile drawer"],
  ["home", "D", "site-header", "corporate home"],
  ["internal-link", "→", "section-nav", "Learn more"],
  ["external-link", "↗", "section-nav", "Visit site"],
] as const;

for (const javaScriptEnabled of [true, false]) {
  test.describe(`project collection (JS ${javaScriptEnabled ? "on" : "off"})`, () => {
    test.use({ javaScriptEnabled });

    test("shows only adopted artwork, visible notes and story links", async ({ page }) => {
      await page.goto(collection);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Project Icons");
      const list = page.getByRole("region", { name: "Project Icons" });
      await expect(list.locator("[data-sg-coll-item]")).toHaveCount(adopted.length);
      await expect(page.locator(".sg-coll iframe, [data-sg-coll-variant], [data-sg-coll-toolbar], [data-sg-coll-panel]")).toHaveCount(0);
      for (const [id, glyph, story, note] of adopted) {
        const item = list.locator(`#item-${id}`);
        await expect(item).toHaveAttribute("href", `#item-${id}`);
        await expect(item).toHaveAccessibleName(new RegExp(note));
        await expect(item.locator("[data-sg-coll-art][aria-hidden=true]")).toHaveText(glyph);
        await expect(item.locator(".sg-coll-note")).toBeVisible();
        await expect(item.locator(".sg-coll-note")).toContainText(note);
        const reference = list.getByRole("listitem").filter({ has: page.locator(`#item-${id}`) }).locator(".sg-coll-reference");
        await expect(reference).toHaveAttribute("href", `/components/${story}`);
      }
      await expect(list.locator("#item-search [lang=ja]")).toHaveText("検索");
      await expect(page.getByRole("link", { name: /Browse more icons/ })).toHaveAttribute(
        "href", "https://zudo-icons.zudolab.dev/browse/fine-line/?icon=brush",
      );
    });

    test("Tab and Enter reach the deep link and its real consumer", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(collection);
      const first = page.locator("#item-search");
      await first.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL(/#item-search$/);
      await page.keyboard.press("Tab");
      const source = page.getByRole("link", { name: "SiteHeader — Search" });
      await expect(source).toBeFocused();
      await expect(source).toHaveCSS("outline-style", "solid");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      await page.keyboard.press("Enter");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("SiteHeader");
    });
  });
}

test("catalog card and sidebar lead to the curated list", async ({ page }) => {
  await page.goto("/components");
  const card = page.locator("[data-sg-coll-card]");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("6 items");
  await expect(page.locator('a[href*="/collections/zudo-icons"]')).toHaveCount(0);
  await expect(page.locator('a[href="/collections/icons"]').first()).toBeAttached();
  await card.getByRole("link", { name: /Project Icons/ }).click();
  await expect(page).toHaveURL(/\/collections\/icons\/?$/);
  await expect(page.locator("#item-search .sg-coll-note")).toBeVisible();
});

test("retired gallery, family and unknown routes use the site's 404", async ({ page }) => {
  for (const slug of ["zudo-icons", "zudo-icons/copper", "icons/rounded", "unknown"]) {
    const response = await page.goto(`/collections/${slug}/`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/404|not found/i);
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.locator("[data-sg-coll-page]")).toHaveCount(0);
  }
});
