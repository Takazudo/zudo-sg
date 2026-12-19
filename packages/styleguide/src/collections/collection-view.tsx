// Server-rendered collection markup (issue #1162). Everything a reader needs
// without JavaScript is here: every item of the current variant with its
// artwork, id and label, real links between variants, and the usage
// templates. The CollectionExplorer island layers filtering, keyboard
// navigation, the details panel and copy controls on top of this DOM.
//
// Contract with the island (collection-explorer.tsx):
//   [data-sg-coll]            grid root; data-collection, data-variant
//   [data-sg-coll-section]    one per group; data-group
//   [data-sg-coll-item]       the cell link; data-id, data-label, data-group,
//                             data-alt (JSON CollectionAltLabel[]),
//                             data-keywords (JSON string[]), visible .sg-coll-note
//                             — the island builds the search haystack from
//                             these, so no field is shipped twice
//   [data-sg-coll-art]        the decorative artwork slot the panel clones
//   [data-sg-coll-empty]      shown when nothing matches
//   [data-sg-coll-variant]    variant links (the island carries ?q / #item over)

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import { groupItems, itemAnchorId, snippetPlaceholderText } from "./model.js";
import type { CollectionArtwork, CollectionItem, ResolvedCollection } from "./types.js";

function isHtmlArtwork(artwork: CollectionArtwork): artwork is { html: string } {
  return typeof artwork === "object" && artwork !== null && !Array.isArray(artwork) && "html" in artwork && typeof (artwork as { html: unknown }).html === "string" && Object.keys(artwork).length === 1;
}

/** The decorative artwork slot: hidden from assistive tech, sized by `--sg-coll-art-n`. */
export function CollectionArt({ artwork }: { artwork: Exclude<CollectionArtwork, null> }): JSX.Element {
  if (isHtmlArtwork(artwork)) {
    return <span class="sg-coll-art" data-sg-coll-art aria-hidden="true" rawHtml={artwork.html} />;
  }
  return (
    <span class="sg-coll-art" data-sg-coll-art aria-hidden="true">
      {artwork as JSX.Element}
    </span>
  );
}

export interface RenderedItem {
  item: CollectionItem;
  artwork: Exclude<CollectionArtwork, null>;
}

/** Runs the host renderer for one variant, dropping items with no artwork there. */
export function renderCollectionItems(collection: ResolvedCollection, variant: string | null): RenderedItem[] {
  const out: RenderedItem[] = [];
  for (const item of collection.items) {
    const artwork = collection.render(item, { variant });
    if (artwork !== null && artwork !== undefined) out.push({ item, artwork });
  }
  return out;
}

function CollectionCell({ item, artwork, annotated, withBase }: RenderedItem & {
  annotated: boolean;
  withBase: (path: string) => string;
}): JSX.Element {
  const alt = item.altLabels ?? [];
  return (
    <li class="sg-coll-li">
      <a
        href={`#${itemAnchorId(item.id)}`}
        id={itemAnchorId(item.id)}
        class="sg-coll-cell"
        data-sg-coll-item
        data-id={item.id}
        data-label={item.label}
        data-group={item.group ?? ""}
        data-alt={alt.length > 0 ? JSON.stringify(alt) : undefined}
        data-keywords={item.keywords && item.keywords.length > 0 ? JSON.stringify(item.keywords) : undefined}
        title={annotated ? undefined : item.label}
      >
        <CollectionArt artwork={artwork} />
        {annotated ? (
          <span class="sg-coll-caption">
            <span class="sg-coll-label">{item.label}</span>
            {alt.map(({ lang, text }) => <span class="sg-coll-alt" lang={lang}>{text}</span>)}
            {item.description ? <span class="sg-coll-note">{item.description}</span> : null}
          </span>
        ) : (
          <>
            <span class="sg-coll-id" aria-hidden="true">{item.id}</span>
            <span class="sg-coll-sr">{`${item.id}, ${item.label}`}</span>
          </>
        )}
      </a>
      {item.reference ? (
        <a
          class="sg-coll-reference"
          href={item.reference.href.startsWith("/") ? withBase(item.reference.href) : item.reference.href}
          aria-label={`${item.reference.label} — ${item.label}`}
        >
          {item.reference.label}
        </a>
      ) : null}
    </li>
  );
}

export interface CollectionGridProps {
  collection: ResolvedCollection;
  variant: string | null;
  items: RenderedItem[];
  withBase?: (path: string) => string;
  /** Accessible name of the whole grid, e.g. "Zudo Icons — Rounded". */
  label: string;
}

/** The SSR grid: one labelled section per group, one link cell per item. */
export function CollectionGrid({ collection, variant, items, label, withBase = (path) => path }: CollectionGridProps): JSX.Element {
  const annotated = items.some(({ item }) => item.description || item.reference);
  const groups = groupItems(items.map((r) => r.item), collection.groupOrder);
  const artworkById = new Map(items.map((r) => [r.item.id, r.artwork]));
  return (
    <div
      class="sg-coll-grid-root"
      data-sg-coll
      data-collection={collection.slug}
      data-variant={variant ?? ""}
      role="region"
      aria-label={label}
    >
      {groups.map(({ group, items: groupItemsList }, index) => {
        const headingId = `sg-coll-group-${index}`;
        return (
          <section class="sg-coll-section" data-sg-coll-section data-group={group ?? ""} aria-labelledby={group ? headingId : undefined}>
            {group ? (
              <h2 class="sg-coll-group-title" id={headingId}>
                {group} <span class="sg-coll-group-count">{groupItemsList.length}</span>
              </h2>
            ) : null}
            <ul class="sg-coll-grid" role="list" data-annotated={annotated ? "" : undefined}>
              {groupItemsList.map((item) => (
                <CollectionCell item={item} artwork={artworkById.get(item.id)!} annotated={annotated} withBase={withBase} />
              ))}
            </ul>
          </section>
        );
      })}
      <p class="sg-coll-empty" data-sg-coll-empty hidden>
        No items match your search.
      </p>
    </div>
  );
}

export interface CollectionVariantNavProps {
  collection: ResolvedCollection;
  current: string | null;
  hrefFor: (variant: string) => string;
}

/** Variant switcher as real links, so it works without JavaScript. */
export function CollectionVariantNav({ collection, current, hrefFor }: CollectionVariantNavProps): JSX.Element | null {
  if (collection.variants.length < 2) return null;
  return (
    <nav class="sg-coll-variants" aria-label={`${collection.title} variants`}>
      <ul class="sg-coll-variant-list" role="list">
        {collection.variants.map((variant) => (
          <li>
            <a
              href={hrefFor(variant.id)}
              class="sg-coll-variant"
              data-sg-coll-variant
              data-variant={variant.id}
              aria-current={variant.id === current ? "page" : undefined}
              title={variant.description}
            >
              {variant.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Usage templates with `<id>` placeholders — the no-JS stand-in for the details panel's copy buttons. */
export function CollectionUsage({ collection, variant }: { collection: ResolvedCollection; variant: string | null }): JSX.Element | null {
  if (collection.snippets.length === 0) return null;
  return (
    <details class="sg-coll-usage" data-sg-coll-usage>
      <summary class="sg-coll-usage-summary">Usage</summary>
      <dl class="sg-coll-usage-list">
        {collection.snippets.map((snippet) => (
          <>
            <dt class="sg-coll-usage-label">{snippet.label}</dt>
            <dd class="sg-coll-usage-code">
              <code>{snippetPlaceholderText(snippet, { variant, collection: collection.slug })}</code>
            </dd>
          </>
        ))}
      </dl>
    </details>
  );
}

/**
 * Inline `<style>` mapping this collection's grid sizes to the artwork
 * custom property, so the persisted size applies before the island loads.
 */
export function collectionSizeCss(sizes: readonly number[], defaultSize?: number): string {
  // The default must lose to the persisted size, so it is a plain rule rather
  // than an inline style on the page wrapper.
  const base = defaultSize === undefined ? "" : `.sg-coll[data-sg-coll-page]{--sg-coll-art-n:${defaultSize}}`;
  return (
    base +
    sizes.map((size) => `:root[data-sg-coll-size="${size}"] .sg-coll{--sg-coll-art-n:${size}}`).join("")
  );
}

export interface CollectionCardProps {
  collection: ResolvedCollection;
  href: string;
}

/** Catalog-index card: a strip of sample items plus the collection's title and size. */
export function CollectionCard({ collection, href }: CollectionCardProps): JSX.Element {
  const variant = collection.defaultVariant;
  const sample = renderCollectionItems(collection, variant).slice(0, collection.previewCount);
  const variantCount = collection.variants.length;
  return (
    <div class="sg-tile sg-coll-card" data-sg-coll-card>
      <div class="sg-coll-card-strip" aria-hidden="true" inert>
        {sample.map(({ artwork }) => (
          <CollectionArt artwork={artwork} />
        ))}
      </div>
      <a href={href} class="sg-tile-meta">
        <h3 class="sg-tile-title">{collection.title}</h3>
        {collection.description ? <p class="sg-tile-desc">{collection.description}</p> : null}
        <p class="sg-tile-count">
          {collection.items.length} item{collection.items.length === 1 ? "" : "s"}
          {variantCount > 1 ? ` · ${variantCount} variants` : ""}
        </p>
      </a>
    </div>
  );
}
