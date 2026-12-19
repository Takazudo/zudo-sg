// @vitest-environment happy-dom
import "../../__tests__/dom-test-setup.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fire, getByRole, renderIsland, renderSsr } from "../../__tests__/helpers/zudo-react.js";
import CollectionExplorer, { type CollectionExplorerProps } from "../collection-explorer.js";
import { CollectionGrid, CollectionVariantNav, renderCollectionItems } from "../collection-view.js";
import { ATTR_COLLECTION_SIZE, LS_COLLECTION_SIZE } from "../model.js";
import { validateCollections } from "../validate.js";

const [collection] = validateCollections([
  {
    slug: "glyphs",
    title: "Glyphs",
    variants: [
      { id: "line", label: "Line" },
      { id: "solid", label: "Solid" },
    ],
    snippets: [{ label: "Import", template: 'import g from "glyphs/{variant}/{id}";' }],
    items: [
      { id: "star", label: "Star", description: "Marks a saved entry.", altLabels: [{ lang: "ja", text: "星" }], keywords: ["favorite", "お気に入り"], group: "shapes" },
      { id: "heart", label: "Heart", altLabels: [{ lang: "ja", text: "ハート" }], group: "shapes" },
      { id: "arrow-up", label: "Arrow up", group: "arrows" },
      { id: "arrow-down", label: "Arrow down", group: "arrows" },
    ],
    render: (item: { id: string }) => ({ html: `<svg viewBox="0 0 24 24" data-art="${item.id}"></svg>` }),
  },
]);

const props: CollectionExplorerProps = {
  collection: "glyphs",
  title: "Glyphs",
  variant: "line",
  variantLabel: "Line",
  total: 4,
  groups: ["arrows", "shapes"],
  gridSizes: [20, 24, 32],
  defaultGridSize: 24,
  inspectSizes: [16, 48],
  snippets: [{ label: "Import", template: 'import g from "glyphs/{variant}/{id}";' }],
};

function Fixture() {
  return (
    <div>
      <CollectionVariantNav collection={collection!} current="line" hrefFor={(v) => (v === "line" ? "/collections/glyphs" : `/collections/glyphs/${v}`)} />
      <CollectionExplorer {...props} />
      <CollectionGrid collection={collection!} variant="line" items={renderCollectionItems(collection!, "line")} label="Glyphs, Line" />
    </div>
  );
}

const cell = (root: Element, id: string) => root.querySelector<HTMLElement>(`[data-id="${id}"]`)!;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute(ATTR_COLLECTION_SIZE);
  window.history.replaceState(null, "", "/collections/glyphs");
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("CollectionExplorer", () => {
  it("SSR keeps every item and ships the toolbar and panel hidden (no dead controls without JS)", () => {
    const html = renderSsr(<Fixture />);
    for (const id of ["star", "heart", "arrow-up", "arrow-down"]) expect(html).toContain(`data-id="${id}"`);
    expect(html).toMatch(/class="sg-coll-toolbar"[^>]*hidden/);
    expect(html).toMatch(/class="sg-coll-panel"[^>]*hidden/);
  });

  it("filters by EN/JA label, keyword and group, with count and empty state, and mirrors ?q in the URL and variant links", async () => {
    const app = renderIsland(Fixture, {});
    await app.flush();
    const root = app.container;
    const input = root.querySelector<HTMLInputElement>(".sg-search-input")!;
    expect((root.querySelector("[data-sg-coll-toolbar]") as HTMLElement).hidden).toBe(false);
    expect(root.textContent).toContain("4 items");

    input.value = "はーと";
    fire(input, "input");
    await app.flush();
    expect(cell(root, "heart").closest("li")!.hidden).toBe(false);
    expect(cell(root, "star").closest("li")!.hidden).toBe(true);
    expect((root.querySelector('[data-sg-coll-section][data-group="arrows"]') as HTMLElement).hidden).toBe(true);
    expect(root.textContent).toContain("1 of 4 shown");
    expect(window.location.search).toBe("?q=%E3%81%AF%E3%83%BC%E3%81%A8");
    expect(root.querySelector<HTMLAnchorElement>('[data-sg-coll-variant][data-variant="solid"]')!.getAttribute("href")).toBe(
      "/collections/glyphs/solid?q=%E3%81%AF%E3%83%BC%E3%81%A8",
    );

    input.value = "お気に入り";
    fire(input, "input");
    await app.flush();
    expect(cell(root, "star").closest("li")!.hidden).toBe(false);

    input.value = "saved entry";
    fire(input, "input");
    await app.flush();
    expect(cell(root, "star").closest("li")!.hidden).toBe(false);
    expect(root.textContent).toContain("1 of 4 shown");

    input.value = "nothing-like-this";
    fire(input, "input");
    await app.flush();
    expect((root.querySelector("[data-sg-coll-empty]") as HTMLElement).hidden).toBe(false);

    fire(getByRole(root, "button", { name: "Clear search" }), "click");
    await app.flush();
    fire(getByRole(root, "button", { name: "arrows" }), "click");
    await app.flush();
    expect(cell(root, "arrow-up").closest("li")!.hidden).toBe(false);
    expect(cell(root, "star").closest("li")!.hidden).toBe(true);
    expect(root.textContent).toContain("2 of 4 shown");
  });

  it("selects on click, shows details cloned from the SSR cell, fills snippets and copies", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const app = renderIsland(Fixture, {});
    await app.flush();
    const root = app.container;
    fire(cell(root, "star"), "click");
    await app.flush();
    expect(cell(root, "star").getAttribute("aria-current")).toBe("true");
    expect(window.location.hash).toBe("#item-star");
    const panel = root.querySelector<HTMLElement>("[data-sg-coll-panel]")!;
    expect(panel.hasAttribute("data-open")).toBe(true);
    expect(panel.querySelector("[data-sg-coll-detail-id]")!.textContent).toBe("star");
    expect(panel.querySelector('[lang="ja"]')!.textContent).toContain("星");
    expect(panel.querySelectorAll('[data-art="star"]')).toHaveLength(3); // stage + two inspection sizes
    expect(panel.textContent).toContain('import g from "glyphs/line/star";');

    fire(getByRole(panel, "button", { name: "Copy Import" }), "click");
    await app.flush();
    await Promise.resolve();
    await app.flush();
    expect(writeText).toHaveBeenCalledWith('import g from "glyphs/line/star";');
    expect(panel.querySelector("[data-sg-coll-announce]")!.textContent).toBe("Copied Import");

    fire(getByRole(panel, "button", { name: "Close details" }), "click");
    await app.flush();
    expect(panel.hasAttribute("data-open")).toBe(false);
    expect(window.location.hash).toBe("");
    expect(document.activeElement).toBe(cell(root, "star"));
  });

  it("restores the selection from #item-… and keeps one roving tab stop", async () => {
    window.history.replaceState(null, "", "/collections/glyphs?q=arrow#item-arrow-down");
    const app = renderIsland(Fixture, {});
    await app.flush();
    const root = app.container;
    expect(root.querySelector<HTMLInputElement>(".sg-search-input")!.value).toBe("arrow");
    expect(cell(root, "arrow-down").getAttribute("aria-current")).toBe("true");
    const stops = [...root.querySelectorAll<HTMLElement>("[data-sg-coll-item]")].filter((c) => c.tabIndex === 0);
    expect(stops.map((c) => c.dataset.id)).toEqual(["arrow-down"]);
  });

  it("moves focus and selection with arrow keys over visible cells only, and Escape closes", async () => {
    // Two cells per visual row: arrows (row 0), shapes (row 1).
    const order = ["arrow-up", "arrow-down", "star", "heart"];
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      const i = order.indexOf(this.dataset.id ?? "");
      return { left: (i % 2) * 100, top: Math.floor(i / 2) * 100, width: 90, height: 90 } as DOMRect;
    });
    const app = renderIsland(Fixture, {});
    await app.flush();
    const root = app.container;
    const up = cell(root, "arrow-up");
    up.focus();
    fire(up, "keydown", { key: "ArrowDown" });
    await app.flush();
    expect(document.activeElement).toBe(cell(root, "star"));
    expect(cell(root, "star").getAttribute("aria-current")).toBe("true");
    fire(cell(root, "star"), "keydown", { key: "ArrowRight" });
    await app.flush();
    expect(document.activeElement).toBe(cell(root, "heart"));
    fire(cell(root, "heart"), "keydown", { key: "Home" });
    await app.flush();
    expect(document.activeElement).toBe(up);
    fire(up, "keydown", { key: "Escape" });
    await app.flush();
    expect(up.hasAttribute("aria-current")).toBe(false);
    expect(root.querySelector("[data-sg-coll-panel]")!.hasAttribute("data-open")).toBe(false);
  });

  it("persists the artwork size on <html> and in localStorage", async () => {
    document.documentElement.setAttribute(ATTR_COLLECTION_SIZE, "32");
    const app = renderIsland(Fixture, {});
    await app.flush();
    expect(getByRole(app.container, "button", { name: "32px" }).getAttribute("aria-pressed")).toBe("true");
    fire(getByRole(app.container, "button", { name: "20px" }), "click");
    await app.flush();
    expect(document.documentElement.getAttribute(ATTR_COLLECTION_SIZE)).toBe("20");
    expect(localStorage.getItem(LS_COLLECTION_SIZE)).toBe("20");
  });
});
