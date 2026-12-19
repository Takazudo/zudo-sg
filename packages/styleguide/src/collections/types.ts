// Compact collection contract (issue #1162). A collection is one engine-owned
// page that lists small host items (icons, glyphs, swatches, emoji…)
// without one story, route or preview iframe per item. The host supplies bulk
// plain-data `items` plus ONE build-time `render` function; the engine owns
// the page, the grid, filtering, keyboard navigation and the details panel.
//
// Only engine fields need to be plain data. `render` runs only during
// SSR (inside the route entrypoint), so no host renderer code reaches the
// browser: the client island works from the server-rendered DOM.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";

/** A non-primary label, tagged with its BCP 47 language (e.g. `{ lang: "ja", text: "ロケット" }`). */
export interface CollectionAltLabel {
  lang: string;
  text: string;
}

/** A project path before the site base, or an absolute HTTPS URL. */
export interface CollectionReference {
  label: string;
  href: string;
}

export interface CollectionItem {
  /** Stable id, unique within the collection. Used for fragments and copied by the details panel. */
  id: string;
  /** Primary human-readable label; part of the cell's accessible name. */
  label: string;
  /** Labels in other languages. Searchable and shown with a `lang` attribute. */
  altLabels?: readonly CollectionAltLabel[];
  /** Extra search terms (aliases, synonyms) in any language. */
  keywords?: readonly string[];
  /** Section the item is listed under; items without one go to an unnamed trailing section. */
  group?: string;
  /** Where and why the project uses this item, visible in the listing and details. */
  description?: string;
  /** A consumer story, source file or design reference. */
  reference?: CollectionReference;
}

/**
 * A mutually exclusive presentation of the same items (e.g. an icon family).
 * One variant is shown at a time; each non-default variant gets its own
 * static page so switching works without JavaScript.
 */
export interface CollectionVariant {
  /** URL segment: lowercase kebab-case. */
  id: string;
  label: string;
  description?: string;
}

/**
 * Copyable usage template. `{id}`, `{variant}` and `{collection}` are replaced
 * with the selected item's id, the current variant id and the collection slug.
 */
export interface CollectionSnippet {
  label: string;
  template: string;
}

/**
 * Artwork for one item: a zudo-react node (module-mode hosts), a
 * framework-free HTML string (any host), or `null` when the item has no
 * drawing in that variant (the item is omitted from that variant's page).
 * The engine wraps the result in a decorative, `aria-hidden` slot sized by
 * CSS — size the artwork to `width: 100%; height: 100%` (an SVG with a
 * `viewBox` and no fixed size does this by default).
 */
export type CollectionArtwork = JSX.Element | { html: string } | null;

export interface CollectionRenderContext {
  /** Current variant id, or `null` for a collection without variants. */
  variant: string | null;
}

export interface CollectionDefinition<Item extends CollectionItem = CollectionItem> {
  /** URL segment: lowercase kebab-case, unique among collections. */
  slug: string;
  title: string;
  description?: string;
  reference?: CollectionReference;
  /** Set false for a short static list with native fragment links and no toolbar or details panel. */
  explorer?: boolean;
  items: readonly Item[];
  // Method syntax on purpose: bivariant, so a `CollectionDefinition<IconItem>`
  // still fits a `CollectionDefinition[]` list.
  render(item: Item, context: CollectionRenderContext): CollectionArtwork;
  variants?: readonly CollectionVariant[];
  /** Variant served at the bare collection URL. Default: the first variant. */
  defaultVariant?: string;
  /** Group display order; unlisted groups follow alphabetically. */
  groupOrder?: readonly string[];
  /** Artwork sizes (CSS px) offered by the grid's size control. Default `[20, 24, 32]`. */
  gridSizes?: readonly number[];
  /** Grid size used before the reader picks one. Default: the middle entry of `gridSizes`. */
  defaultGridSize?: number;
  /** Artwork sizes (CSS px) shown side by side in the details panel. Default `[16, 20, 24, 32, 48, 64]`. */
  inspectSizes?: readonly number[];
  snippets?: readonly CollectionSnippet[];
  /** Number of items shown on the catalog index's collection card. Default 12. */
  previewCount?: number;
}

/** A definition after `validateCollections()`: defaults filled, data copied. */
export interface ResolvedCollection<Item extends CollectionItem = CollectionItem> {
  slug: string;
  title: string;
  description: string | null;
  reference?: CollectionReference;
  explorer?: boolean;
  items: readonly Item[];
  render(item: Item, context: CollectionRenderContext): CollectionArtwork;
  variants: readonly CollectionVariant[];
  defaultVariant: string | null;
  groupOrder: readonly string[];
  gridSizes: readonly number[];
  defaultGridSize: number;
  inspectSizes: readonly number[];
  snippets: readonly CollectionSnippet[];
  previewCount: number;
}
