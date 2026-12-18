import { describe, expect, it } from "vitest";
import {
  collectionPath,
  collectionSizeRestoreScript,
  collectionVariantPattern,
  fillSnippet,
  groupItems,
  itemAnchorId,
  itemSearchText,
  matchesQuery,
  nextCellIndex,
  normalizeSearchText,
  snippetPlaceholderText,
  type CellRect,
} from "../model.js";

describe("normalizeSearchText", () => {
  it("folds case, full-width forms, half-width kana and katakana to hiragana", () => {
    expect(normalizeSearchText("ＲＯＣＫＥＴ")).toBe("rocket");
    expect(normalizeSearchText("ロケット")).toBe("ろけっと");
    expect(normalizeSearchText("ﾛｹｯﾄ")).toBe("ろけっと");
    expect(normalizeSearchText("  Book   Open ")).toBe("book open");
  });
});

describe("itemSearchText / matchesQuery", () => {
  const rocket = {
    id: "book-open",
    label: "Open book",
    altLabels: [{ lang: "ja", text: "開いた本" }],
    keywords: ["read", "マニュアル"],
    group: "content",
  };
  const haystack = itemSearchText(rocket);

  it.each([
    ["", true],
    ["book", true],
    ["book open", true],
    ["BOOK-OPEN", true],
    ["開いた", true],
    ["まにゅある", true],
    ["マニュアル", true],
    ["content", true],
    ["read book", true],
    ["rocket", false],
    ["book rocket", false],
  ])("query %j matches: %s", (query, expected) => {
    expect(matchesQuery(haystack, query)).toBe(expected);
  });

  it("does not let a term span two fields", () => {
    expect(matchesQuery(itemSearchText({ id: "ab", label: "cd" }), "bc")).toBe(false);
  });
});

describe("fillSnippet / snippetPlaceholderText", () => {
  const template = 'import icon from "pkg/{variant}/{id}"; // {collection} {other}';
  it("fills the three known placeholders and leaves others", () => {
    expect(fillSnippet(template, { id: "rocket", variant: "rounded", collection: "icons" })).toBe(
      'import icon from "pkg/rounded/rocket"; // icons {other}',
    );
  });
  it("shows <id> in the no-JS usage text", () => {
    expect(snippetPlaceholderText({ label: "Import", template }, { variant: "rounded", collection: "icons" })).toBe(
      'import icon from "pkg/rounded/<id>"; // icons {other}',
    );
    expect(snippetPlaceholderText({ label: "Import", template: "{variant}" }, { variant: null, collection: "icons" })).toBe("<variant>");
  });
});

describe("groupItems", () => {
  const items = [
    { id: "a", label: "A", group: "zeta" },
    { id: "b", label: "B" },
    { id: "c", label: "C", group: "alpha" },
    { id: "d", label: "D", group: "first" },
    { id: "e", label: "E", group: "alpha" },
  ];
  it("puts groupOrder first, then the rest alphabetically, then ungrouped; keeps item order", () => {
    expect(groupItems(items, ["first", "missing"]).map((g) => [g.group, g.items.map((i) => i.id)])).toEqual([
      ["first", ["d"]],
      ["alpha", ["c", "e"]],
      ["zeta", ["a"]],
      [null, ["b"]],
    ]);
  });
});

describe("paths and ids", () => {
  it("builds the default-variant URL bare and other variants as a child segment", () => {
    expect(collectionPath("/collections/[collection]", "icons")).toBe("/collections/icons");
    expect(collectionPath("/collections/[collection]/", "icons", "rounded", "rounded")).toBe("/collections/icons");
    expect(collectionPath("/collections/[collection]", "icons", "solid", "rounded")).toBe("/collections/icons/solid");
    expect(collectionVariantPattern("/sets/[collection]/")).toBe("/sets/[collection]/[variant]");
  });
  it("makes DOM-safe fragment ids", () => {
    expect(itemAnchorId("book-open")).toBe("item-book-open");
    expect(itemAnchorId("a.b c")).toBe("item-a_b_c");
  });
  it("restore script only accepts sizes the collection offers", () => {
    const script = collectionSizeRestoreScript([20, 24]);
    const attrs: Record<string, string> = {};
    const run = (stored: string | null) => {
      new Function("localStorage", "document", script)(
        { getItem: () => stored },
        { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
      );
    };
    run("99");
    expect(attrs).toEqual({});
    run("24");
    expect(attrs).toEqual({ "data-sg-coll-size": "24" });
  });
});

describe("nextCellIndex", () => {
  // Two sections: a 4-column row pair, then a 3-column section below.
  const rect = (col: number, row: number): CellRect => ({ left: col * 100, top: row * 100, width: 90, height: 90 });
  const rects = [rect(0, 0), rect(1, 0), rect(2, 0), rect(3, 0), rect(0, 1), rect(1, 1), rect(0, 3), rect(1, 3), rect(2, 3)];

  it("walks DOM order for left/right and clamps at the ends", () => {
    expect(nextCellIndex(rects, 3, "ArrowRight")).toBe(4);
    expect(nextCellIndex(rects, 8, "ArrowRight")).toBe(8);
    expect(nextCellIndex(rects, 0, "ArrowLeft")).toBe(0);
  });
  it("moves to the nearest-centred cell of the adjacent visual row", () => {
    expect(nextCellIndex(rects, 1, "ArrowDown")).toBe(5);
    expect(nextCellIndex(rects, 3, "ArrowDown")).toBe(5);
    expect(nextCellIndex(rects, 5, "ArrowDown")).toBe(7);
    expect(nextCellIndex(rects, 8, "ArrowUp")).toBe(5);
    expect(nextCellIndex(rects, 2, "ArrowUp")).toBe(2);
    expect(nextCellIndex(rects, 7, "ArrowDown")).toBe(7);
  });
  it("Home/End jump to the first and last visible cell; empty grids return -1", () => {
    expect(nextCellIndex(rects, 4, "Home")).toBe(0);
    expect(nextCellIndex(rects, 4, "End")).toBe(8);
    expect(nextCellIndex([], 0, "End")).toBe(-1);
  });
});
