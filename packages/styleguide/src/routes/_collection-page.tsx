// Shared body of the two collection entrypoints (issue #1162):
// `collection.tsx` serves the default variant at the bare collection URL and
// `collection-variant.tsx` every other variant at `<collection>/<variant>`.
// One page per variant, never one per item; artwork renders inline (no
// preview iframes), and the single CollectionExplorer island enhances it.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { ContentView } from "@takazudo/zfb/content";
import { Island } from "@takazudo/zfb";
import { StyleguideLayout } from "../chrome/index.js";
import {
  CollectionGrid,
  CollectionUsage,
  CollectionVariantNav,
  collectionPath,
  collectionSizeCss,
  collectionSizeRestoreScript,
  groupItems,
  renderCollectionItems,
} from "../collections/index.js";
import CollectionExplorer from "../collections/collection-explorer.js";
import { collectionNavSlug } from "../registry/index.js";
import { chromeProps } from "./_chrome.js";
import { ctx, withBase } from "./_context.js";
import { getCollection } from "./_collections.js";

export async function renderCollectionPage(content: ContentView, slug: string, variantId: string | null): Promise<JSX.Element> {
  const collection = getCollection(slug);
  const variant = collection
    ? (variantId ?? collection.defaultVariant)
    : null;
  const variantEntry = collection?.variants.find((v) => v.id === variant) ?? null;
  const pathOf = (v: string | null) => (collection ? collectionPath(ctx.routes.collection, collection.slug, v, collection.defaultVariant) : "");
  const pageTitle = collection ? (variantEntry ? `${collection.title} — ${variantEntry.label}` : collection.title) : "Not found";
  const activeSlug = collectionNavSlug(slug);
  const chrome = await chromeProps(content, {
    pageTitle,
    path: collection ? pathOf(variant) : ctx.routes.collection.replace("[collection]", slug),
    activeSlug,
    extraHead: collection ? (
      <>
        <style rawHtml={collectionSizeCss(collection.explorer === false ? [] : collection.gridSizes, collection.defaultGridSize)} />
        {collection.explorer !== false ? <script rawHtml={collectionSizeRestoreScript(collection.gridSizes)} /> : null}
      </>
    ) : undefined,
  });

  if (!collection) {
    return (
      <StyleguideLayout {...chrome} activeSlug={activeSlug} contentWide>
        <p class="text-sg-muted">Collection not found: {slug}</p>
      </StyleguideLayout>
    );
  }

  const items = renderCollectionItems(collection, variant);
  const groups = groupItems(items.map((r) => r.item), collection.groupOrder)
    .map((g) => g.group)
    .filter((g): g is string => g !== null);

  return (
    <StyleguideLayout {...chrome} activeSlug={activeSlug} contentWide>
      <div class="sg-coll" data-sg-coll-page>
        <header class="sg-coll-header">
          <h1 class="text-heading font-bold">{collection.title}</h1>
          {collection.description ? <p class="sg-coll-intro">{collection.description}</p> : null}
          <p class="sg-coll-meta">
            {items.length} item{items.length === 1 ? "" : "s"}
            {variantEntry ? <> · {variantEntry.label}{variantEntry.description ? <> — {variantEntry.description}</> : null}</> : null}
          </p>
          {collection.reference ? (
            <a
              class="sg-coll-reference"
              href={collection.reference.href.startsWith("/") ? withBase(collection.reference.href) : collection.reference.href}
            >
              {collection.reference.label}
            </a>
          ) : null}
        </header>
        <CollectionVariantNav collection={collection} current={variant} hrefFor={(v) => withBase(pathOf(v))} />
        <CollectionUsage collection={collection} variant={variant} />
        <div class="sg-coll-layout">
          {collection.explorer !== false ? (
            <Island when="load">
              <CollectionExplorer
                collection={collection.slug}
                title={collection.title}
                variant={variant}
                variantLabel={variantEntry?.label ?? null}
                total={items.length}
                groups={groups}
                gridSizes={[...collection.gridSizes]}
                defaultGridSize={collection.defaultGridSize}
                inspectSizes={[...collection.inspectSizes]}
                snippets={[...collection.snippets]}
              />
            </Island>
          ) : null}
          <CollectionGrid
            withBase={withBase}
            collection={collection}
            variant={variant}
            items={items}
            label={variantEntry ? `${collection.title}, ${variantEntry.label}` : collection.title}
          />
        </div>
      </div>
    </StyleguideLayout>
  );
}
