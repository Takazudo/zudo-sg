// @takazudo/zudo-sg/collections — compact collection contract, validation,
// pure helpers and the server-rendered markup (issue #1162). The
// CollectionExplorer island is a separate subpath
// (`@takazudo/zudo-sg/collections/collection-explorer`) so importing this
// barrel never pulls client code into a host config or SSR graph.

export type {
  CollectionAltLabel,
  CollectionArtwork,
  CollectionDefinition,
  CollectionItem,
  CollectionReference,
  CollectionRenderContext,
  CollectionSnippet,
  CollectionVariant,
  ResolvedCollection,
} from "./types.js";
export {
  DEFAULT_GRID_SIZES,
  DEFAULT_INSPECT_SIZES,
  DEFAULT_PREVIEW_COUNT,
  defineCollection,
  validateCollections,
} from "./validate.js";
export {
  ATTR_COLLECTION_SIZE,
  LS_COLLECTION_SIZE,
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
} from "./model.js";
export type { CellRect, CollectionItemGroup, GridKey, SnippetValues } from "./model.js";
export {
  CollectionArt,
  CollectionCard,
  CollectionGrid,
  CollectionUsage,
  CollectionVariantNav,
  collectionSizeCss,
  renderCollectionItems,
} from "./collection-view.js";
export type { CollectionCardProps, CollectionGridProps, CollectionVariantNavProps, RenderedItem } from "./collection-view.js";
