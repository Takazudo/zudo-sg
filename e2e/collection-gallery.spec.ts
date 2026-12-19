import { expect, test, type Page } from "@playwright/test";

// Compact collections (#1162): the Zudo Icons demo collection is one page per
// family with every item as a compact cell — no story, route or preview
// iframe per icon. The grid must work without JavaScript; the explorer island
// adds filtering, keyboard navigation, a size control and the details panel.

const COLLECTION = "/collections/zudo-icons/";
const ITEMS = 240;

async function hasHorizontalScroll(page: Page): Promise<boolean> {
  return page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
}

const cells = (page: Page) => page.locator("[data-sg-coll-item]");
const visibleCells = (page: Page) => page.locator("[data-sg-coll-item]:visible");
const count = (page: Page) => page.locator("[data-sg-coll-count]");
const search = (page: Page) =>
  page.getByRole("searchbox", { name: /filter|search/i });
const panel = (page: Page) => page.locator("[data-sg-coll-panel]");

test.describe("compact collection", () => {
  test("renders every item as a compact inline cell, no iframes", async ({
    page,
  }) => {
    await page.goto(COLLECTION);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Zudo Icons",
    );
    await expect(cells(page)).toHaveCount(ITEMS);
    await expect(page.locator(".sg-coll iframe")).toHaveCount(0);
    // Every cell has an accessible name and a hidden decorative artwork.
    const first = cells(page).first();
    await expect(first).toHaveAccessibleName(/.+/);
    await expect(first.locator("[data-sg-coll-art]")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(first.locator("svg")).toHaveCount(1);
  });

  test("lists collections on the catalog and in the sidebar", async ({
    page,
  }) => {
    await page.goto("/components");
    const card = page.locator(".sg-coll-card");
    await expect(card).toHaveCount(1);
    await expect(card).toContainText("240 items");
    // Like component tiles, the title block is the link; the strip is decorative.
    await card.getByRole("link", { name: /Zudo Icons/ }).click();
    await expect(page).toHaveURL(/\/collections\/zudo-icons\/?$/);
  });

  test("filters by English and Japanese keywords and restores from the URL", async ({
    page,
  }) => {
    await page.goto(COLLECTION);
    await search(page).fill("rocket");
    await expect(count(page)).toContainText(`of ${ITEMS}`);
    await expect(page.locator('[data-id="rocket"]')).toBeVisible();
    const english = await visibleCells(page).count();
    expect(english).toBeGreaterThan(0);
    expect(english).toBeLessThan(ITEMS);

    await search(page).fill("ほん");
    await expect(visibleCells(page)).toHaveCount(1);
    await expect(count(page)).toHaveText(`1 of ${ITEMS} shown`);
    await expect(page).toHaveURL(/[?&]q=/);

    await search(page).fill("zz-no-such-item");
    await expect(visibleCells(page)).toHaveCount(0);
    await expect(page.locator("[data-sg-coll-empty]")).toBeVisible();

    await page.goto(`${COLLECTION}?q=${encodeURIComponent("ほん")}`);
    await expect(search(page)).toHaveValue("ほん");
    await expect(visibleCells(page)).toHaveCount(1);
  });

  test("selects with click and keyboard, shows details, closes on Escape", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(COLLECTION);
    const rocket = page.locator('[data-id="rocket"]');
    await rocket.click();
    await expect(rocket).toHaveAttribute("aria-current", "true");
    await expect(page).toHaveURL(/#item-rocket$/);
    await expect(panel(page)).toBeVisible();
    await expect(page.locator("[data-sg-coll-detail-id]")).toHaveText("rocket");
    await expect(panel(page)).toContainText("開始");

    await page.keyboard.press("ArrowRight");
    const next = page.locator('[data-sg-coll-item][aria-current="true"]');
    await expect(next).not.toHaveAttribute("data-id", "rocket");
    await expect(next).toBeFocused();
    const nextId = await next.getAttribute("data-id");

    await page.keyboard.press("Escape");
    // On a wide layout the panel column stays, showing a hint; it is closed.
    await expect(panel(page)).not.toHaveAttribute("data-open", /.*/);
    await expect(
      page.locator('[data-sg-coll-item][aria-current="true"]'),
    ).toHaveCount(0);
    await expect(page).not.toHaveURL(/#item-/);
    await expect(page.locator(`[data-id="${nextId}"]`)).toBeFocused();
  });

  test("switches family with the variant nav and keeps the filter", async ({
    page,
  }) => {
    await page.goto(`${COLLECTION}?q=rocket`);
    await page.locator('[data-sg-coll-variant][data-variant="copper"]').click();
    await expect(page).toHaveURL(/\/collections\/zudo-icons\/copper\/?\?q=rocket/);
    await expect(
      page.locator('[data-sg-coll-variant][data-variant="copper"]'),
    ).toHaveAttribute("aria-current", "page");
    await expect(search(page)).toHaveValue("rocket");
    await expect(cells(page)).toHaveCount(ITEMS);
  });

  test("size control changes the cell artwork and persists", async ({
    page,
  }) => {
    await page.goto(COLLECTION);
    const art = cells(page).first().locator("[data-sg-coll-art]");
    await page.getByRole("button", { name: "32px" }).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-sg-coll-size",
      "32",
    );
    await expect
      .poll(async () => (await art.boundingBox())?.width)
      .toBe(32);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute(
      "data-sg-coll-size",
      "32",
    );
  });

  test("copies the item id", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions are chromium-only");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${COLLECTION}#item-rocket`);
    await expect(panel(page)).toBeVisible();
    await panel(page).getByRole("button", { name: /copy id/i }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe("rocket");
  });

  // WCAG 2.2 SC 2.4.11: below the 46rem panel breakpoint the details panel is
  // a fixed bottom sheet; the focused cell must stay visible above it.
  for (const [width, height] of [
    [390, 844],
    [768, 1000],
  ] as const) {
    test(`keeps the focused cell clear of the bottom sheet at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto(COLLECTION);
      await search(page).focus();
      await page.keyboard.press("ArrowDown");
      for (let i = 0; i < 4; i += 1) await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
      await expect(panel(page)).toBeVisible();

      const assertClear = async () => {
        await expect
          .poll(() =>
            page.evaluate(() => {
              const cell = document.activeElement as HTMLElement | null;
              const sheet = document.querySelector("[data-sg-coll-panel]");
              if (!cell?.matches("[data-sg-coll-item]") || !sheet) return "no focus";
              const c = cell.getBoundingClientRect();
              const s = sheet.getBoundingClientRect();
              if (getComputedStyle(sheet).position !== "fixed") return "not a sheet";
              return c.bottom <= s.top && c.top >= 0 ? "clear" : `cell ${c.top}-${c.bottom}, sheet ${s.top}`;
            }),
          )
          .toBe("clear");
      };
      await assertClear();
      for (let i = 0; i < 3; i += 1) {
        await page.keyboard.press("ArrowDown");
        await assertClear();
      }
    });
  }

  for (const width of [390, 1280]) {
    test(`fits ${width}px without horizontal scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${COLLECTION}#item-rocket`);
      await expect(panel(page)).toBeVisible();
      expect(await hasHorizontalScroll(page)).toBe(false);
    });
  }
});

test.describe("compact collection without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("keeps every cell, links and family navigation usable", async ({
    page,
  }) => {
    await page.goto(`${COLLECTION}#item-rocket`);
    await expect(cells(page)).toHaveCount(ITEMS);
    await expect(search(page)).toBeHidden();
    await expect(page.locator('[data-id="rocket"]')).toHaveAttribute(
      "href",
      "#item-rocket",
    );
    await expect(page.locator(".sg-coll-usage")).toBeAttached();
    await page.locator('[data-sg-coll-variant][data-variant="pixel"]').click();
    await expect(page).toHaveURL(/\/collections\/zudo-icons\/pixel\/?$/);
  });
});
