// Pure, browser-safe helpers shared by the collection route (SSR) and the
// CollectionExplorer island (issue #1162). No DOM access and no zudo-react
// here, so every rule the two sides must agree on is unit-testable alone.

import type { CollectionItem, CollectionSnippet } from "./types.js";

/** `<html>` attribute holding the reader's grid artwork size (CSS px). */
export const ATTR_COLLECTION_SIZE = "data-sg-coll-size";
/** localStorage key, shared by every collection (styleguide-private `sg-` namespace). */
export const LS_COLLECTION_SIZE = "sg-collection-size";

/**
 * Folds the differences a reader should not have to type: Unicode
 * compatibility forms (full-width Latin, half-width kana) via NFKC, case,
 * and katakana vs hiragana, so `ろけっと`, `ロケット` and `ﾛｹｯﾄ` all match.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/\s+/g, " ")
    .trim();
}

/** The normalized haystack the SSR cell carries for the client filter. */
export function itemSearchText(item: CollectionItem): string {
  return normalizeSearchText(
    [
      item.id,
      item.id.replace(/-/g, " "),
      item.label,
      ...(item.altLabels ?? []).map((alt) => alt.text),
      ...(item.keywords ?? []),
      item.group ?? "",
      item.description ?? "",
    ].join("\n"),
  ).replace(/ ?\n ?/g, "\n");
}

/** Every whitespace-separated query term must occur in the haystack. An empty query matches. */
export function matchesQuery(haystack: string, query: string): boolean {
  const terms = normalizeSearchText(query).split(" ").filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export interface SnippetValues {
  id: string;
  variant: string | null;
  collection: string;
}

/** Replaces `{id}`, `{variant}` and `{collection}`; other braces are left alone. */
export function fillSnippet(template: string, values: SnippetValues): string {
  return template.replace(/\{(id|variant|collection)\}/g, (_m, key: keyof SnippetValues) => values[key] ?? "");
}

/** The no-JS usage text: placeholders shown as readable markers (`<id>`). */
export function snippetPlaceholderText(snippet: CollectionSnippet, values: Omit<SnippetValues, "id">): string {
  return snippet.template.replace(/\{(id|variant|collection)\}/g, (_m, key: string) =>
    key === "id" ? "<id>" : (values[key as "variant" | "collection"] ?? `<${key}>`),
  );
}

export interface CollectionItemGroup<Item extends CollectionItem = CollectionItem> {
  /** `null` = items with no `group`, listed last under no heading. */
  group: string | null;
  items: Item[];
}

/** Groups in `groupOrder` first, then the remaining named groups alphabetically, then ungrouped. Item order is kept. */
export function groupItems<Item extends CollectionItem>(
  items: readonly Item[],
  groupOrder: readonly string[] = [],
): CollectionItemGroup<Item>[] {
  const byGroup = new Map<string | null, Item[]>();
  for (const item of items) {
    const key = item.group ?? null;
    const list = byGroup.get(key);
    if (list) list.push(item);
    else byGroup.set(key, [item]);
  }
  const named = [...byGroup.keys()].filter((g): g is string => g !== null);
  const ordered = [
    ...groupOrder.filter((g) => byGroup.has(g)),
    ...named.filter((g) => !groupOrder.includes(g)).sort((a, b) => a.localeCompare(b)),
  ];
  const groups: CollectionItemGroup<Item>[] = ordered.map((group) => ({ group, items: byGroup.get(group)! }));
  const ungrouped = byGroup.get(null);
  if (ungrouped) groups.push({ group: null, items: ungrouped });
  return groups;
}

/** DOM-safe fragment id for an item cell (`#rocket`, `#book-open`). */
export function itemAnchorId(id: string): string {
  return `item-${id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
}

/** The `[collection]` URL for a collection, or its `[collection]/[variant]` sibling for a non-default variant. */
export function collectionPath(
  pattern: string,
  slug: string,
  variant: string | null = null,
  defaultVariant: string | null = null,
): string {
  const base = pattern.replace("[collection]", slug).replace(/\/+$/, "");
  return variant === null || variant === defaultVariant ? base : `${base}/${variant}`;
}

/** The `[collection]/[variant]` route pattern derived from the configured `[collection]` pattern. */
export function collectionVariantPattern(pattern: string): string {
  return `${pattern.replace(/\/+$/, "")}/[variant]`;
}

export interface CellRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type GridKey = "ArrowRight" | "ArrowLeft" | "ArrowDown" | "ArrowUp" | "Home" | "End";

export function isGridKey(key: string): key is GridKey {
  return ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(key);
}

/**
 * Index of the cell a key moves to, from the VISIBLE cells' rects in DOM
 * order. Left/Right walk DOM order (so they cross section boundaries);
 * Up/Down pick the nearest-centred cell in the adjacent visual row, which
 * works across sections whose rows are not aligned. Returns `current` at an
 * edge.
 */
export function nextCellIndex(rects: readonly CellRect[], current: number, key: GridKey): number {
  const last = rects.length - 1;
  if (last < 0) return -1;
  const from = Math.min(Math.max(current, 0), last);
  switch (key) {
    case "Home":
      return 0;
    case "End":
      return last;
    case "ArrowRight":
      return Math.min(from + 1, last);
    case "ArrowLeft":
      return Math.max(from - 1, 0);
  }
  const here = rects[from]!;
  const centre = (r: CellRect) => r.left + r.width / 2;
  const rowTolerance = Math.max(1, here.height / 2);
  const down = key === "ArrowDown";
  let rowTop: number | null = null;
  for (const rect of rects) {
    const beyond = down ? rect.top > here.top + rowTolerance : rect.top < here.top - rowTolerance;
    if (!beyond) continue;
    if (rowTop === null || (down ? rect.top < rowTop : rect.top > rowTop)) rowTop = rect.top;
  }
  if (rowTop === null) return from;
  let best = from;
  let bestDistance = Infinity;
  rects.forEach((rect, index) => {
    if (Math.abs(rect.top - rowTop!) > rowTolerance) return;
    const distance = Math.abs(centre(rect) - centre(here));
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/**
 * Inline `<head>` script: restores the persisted grid size before first paint
 * when it is one the current collection offers. Self-contained on purpose —
 * an inline script cannot import this module.
 */
export function collectionSizeRestoreScript(sizes: readonly number[]): string {
  return [
    "try{",
    `var v=Number(localStorage.getItem(${JSON.stringify(LS_COLLECTION_SIZE)}));`,
    `if(${JSON.stringify([...sizes])}.indexOf(v)>-1)`,
    `document.documentElement.setAttribute(${JSON.stringify(ATTR_COLLECTION_SIZE)},String(v))`,
    "}catch(e){}",
  ].join("");
}
