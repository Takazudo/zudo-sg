// Build-time validation of the host's collections module (issue #1162). Runs at
// module evaluation of the route-side `_collections.ts`, i.e. during the build,
// so a bad definition fails the build with the collection and field named.

import { itemAnchorId } from "./model.js";
import type {
  CollectionDefinition,
  CollectionItem,
  CollectionReference,
  CollectionSnippet,
  CollectionVariant,
  ResolvedCollection,
} from "./types.js";

export const DEFAULT_GRID_SIZES: readonly number[] = Object.freeze([20, 24, 32]);
export const DEFAULT_INSPECT_SIZES: readonly number[] = Object.freeze([16, 20, 24, 32, 48, 64]);
export const DEFAULT_PREVIEW_COUNT = 12;

/** Lowercase kebab-case, the same shape story slugs use. */
const SEGMENT_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function fail(message: string): never {
  throw new Error(`[zudo-sg] collections: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function nonEmptyString(where: string, value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") fail(`${where} must be a non-empty string`);
  return value;
}

function optionalString(where: string, value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return nonEmptyString(where, value);
}

function stringList(where: string, value: unknown): string[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.some((v) => typeof v !== "string")) fail(`${where} must be an array of strings`);
  return [...value];
}

function sizeList(where: string, value: unknown, fallback: readonly number[]): number[] {
  if (value === undefined || value === null) return [...fallback];
  if (!Array.isArray(value) || value.length === 0) fail(`${where} must be a non-empty array of sizes`);
  for (const size of value) {
    if (typeof size !== "number" || !Number.isInteger(size) || size < 8 || size > 512) {
      fail(`${where} must hold integer CSS pixel sizes between 8 and 512 (got ${JSON.stringify(size)})`);
    }
  }
  const sorted = [...new Set(value as number[])].sort((a, b) => a - b);
  if (sorted.length !== value.length) fail(`${where} must not repeat a size`);
  return sorted;
}

function validateReference(where: string, value: unknown): CollectionReference | undefined {
  if (value === undefined) return undefined;
  if (!isRecord(value)) fail(`${where} must be { label, href }`);
  const label = nonEmptyString(`${where}.label`, value.label);
  const href = nonEmptyString(`${where}.href`, value.href);
  // Reject network paths, backslashes and whitespace before URL parsing can normalize them.
  const local = href.startsWith("/") && !href.startsWith("//");
  if (/[\\\s\p{Cc}]/u.test(href) || (!local && !href.startsWith("https://"))) {
    fail(`${where}.href must be a site path or HTTPS URL`);
  }
  try {
    const url = new URL(href, "https://example.org");
    if (url.username || url.password || url.pathname.startsWith("//")) throw new Error();
  } catch {
    fail(`${where}.href must be a site path or HTTPS URL without credentials`);
  }
  return { label, href };
}

function validateItem(where: string, value: unknown): CollectionItem {
  if (!isRecord(value)) fail(`${where} must be an object`);
  const id = nonEmptyString(`${where}.id`, value.id);
  const label = nonEmptyString(`${where}.label`, value.label);
  let altLabels: CollectionItem["altLabels"];
  if (value.altLabels !== undefined) {
    if (!Array.isArray(value.altLabels)) fail(`${where}.altLabels must be an array of { lang, text }`);
    altLabels = value.altLabels.map((alt, i) => {
      if (!isRecord(alt)) fail(`${where}.altLabels[${i}] must be { lang, text }`);
      return { lang: nonEmptyString(`${where}.altLabels[${i}].lang`, alt.lang), text: nonEmptyString(`${where}.altLabels[${i}].text`, alt.text) };
    });
  }
  return {
    ...(value as unknown as CollectionItem),
    id,
    label,
    altLabels,
    keywords: stringList(`${where}.keywords`, value.keywords),
    group: optionalString(`${where}.group`, value.group) ?? undefined,
    description: optionalString(`${where}.description`, value.description) ?? undefined,
    reference: validateReference(`${where}.reference`, value.reference),
  };
}

function validateVariants(where: string, value: unknown): CollectionVariant[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail(`${where} must be an array of { id, label }`);
  const seen = new Set<string>();
  return value.map((variant, i) => {
    if (!isRecord(variant)) fail(`${where}[${i}] must be { id, label, description? }`);
    const id = nonEmptyString(`${where}[${i}].id`, variant.id);
    if (!SEGMENT_RE.test(id)) fail(`${where}[${i}].id "${id}" must be lowercase kebab-case`);
    if (seen.has(id)) fail(`${where} repeats the id "${id}"`);
    seen.add(id);
    const description = optionalString(`${where}[${i}].description`, variant.description);
    return { id, label: nonEmptyString(`${where}[${i}].label`, variant.label), ...(description ? { description } : {}) };
  });
}

function validateSnippets(where: string, value: unknown): CollectionSnippet[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail(`${where} must be an array of { label, template }`);
  return value.map((snippet, i) => {
    if (!isRecord(snippet)) fail(`${where}[${i}] must be { label, template }`);
    return {
      label: nonEmptyString(`${where}[${i}].label`, snippet.label),
      template: nonEmptyString(`${where}[${i}].template`, snippet.template),
    };
  });
}

function validateCollection(index: number, value: unknown): ResolvedCollection {
  const at = `collections[${index}]`;
  if (!isRecord(value)) fail(`${at} must be a collection definition object`);
  const slug = nonEmptyString(`${at}.slug`, value.slug);
  if (!SEGMENT_RE.test(slug)) fail(`${at}.slug "${slug}" must be lowercase kebab-case`);
  const where = `collection "${slug}"`;
  if (typeof value.render !== "function") fail(`${where}: render must be a function (item, { variant }) => artwork`);
  if (!Array.isArray(value.items) || value.items.length === 0) fail(`${where}: items must be a non-empty array`);

  const ids = new Set<string>();
  const anchors = new Map<string, string>();
  const items = value.items.map((item, i) => {
    const checked = validateItem(`${where} items[${i}]`, item);
    if (ids.has(checked.id)) fail(`${where}: item id "${checked.id}" is repeated`);
    ids.add(checked.id);
    const anchor = itemAnchorId(checked.id);
    const clash = anchors.get(anchor);
    if (clash !== undefined) fail(`${where}: item ids "${clash}" and "${checked.id}" share the anchor #${anchor}`);
    anchors.set(anchor, checked.id);
    return checked;
  });

  const variants = validateVariants(`${where} variants`, value.variants);
  let defaultVariant: string | null = variants[0]?.id ?? null;
  if (value.defaultVariant !== undefined) {
    const requested = nonEmptyString(`${where} defaultVariant`, value.defaultVariant);
    if (!variants.some((v) => v.id === requested)) fail(`${where}: defaultVariant "${requested}" is not one of its variants`);
    defaultVariant = requested;
  }

  const gridSizes = sizeList(`${where} gridSizes`, value.gridSizes, DEFAULT_GRID_SIZES);
  let defaultGridSize = gridSizes[Math.floor((gridSizes.length - 1) / 2)]!;
  if (value.defaultGridSize !== undefined) {
    if (!gridSizes.includes(value.defaultGridSize as number)) {
      fail(`${where}: defaultGridSize ${JSON.stringify(value.defaultGridSize)} is not one of gridSizes`);
    }
    defaultGridSize = value.defaultGridSize as number;
  }

  let previewCount = DEFAULT_PREVIEW_COUNT;
  if (value.previewCount !== undefined) {
    if (typeof value.previewCount !== "number" || !Number.isInteger(value.previewCount) || value.previewCount < 0) {
      fail(`${where}: previewCount must be a non-negative integer`);
    }
    previewCount = value.previewCount;
  }

  if (value.explorer !== undefined && typeof value.explorer !== "boolean") fail(`${where} explorer must be a boolean`);
  const definition = value as unknown as CollectionDefinition;
  return {
    slug,
    title: nonEmptyString(`${where} title`, value.title),
    description: optionalString(`${where} description`, value.description),
    reference: validateReference(`${where} reference`, value.reference),
    explorer: value.explorer ?? true,
    items,
    render: (item, context) => definition.render(item, context),
    variants,
    defaultVariant,
    groupOrder: stringList(`${where} groupOrder`, value.groupOrder),
    gridSizes,
    defaultGridSize,
    inspectSizes: sizeList(`${where} inspectSizes`, value.inspectSizes, DEFAULT_INSPECT_SIZES),
    snippets: validateSnippets(`${where} snippets`, value.snippets),
    previewCount,
  };
}

/**
 * Validates the host module's `collections` export and fills defaults.
 * `undefined`/`null` (no module configured) yields `[]`.
 */
export function validateCollections(value: unknown): ResolvedCollection[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) fail("the module must export `collections` (or a default export) as an array");
  const seen = new Set<string>();
  return value.map((entry, i) => {
    const resolved = validateCollection(i, entry);
    if (seen.has(resolved.slug)) fail(`slug "${resolved.slug}" is used by more than one collection`);
    seen.add(resolved.slug);
    return resolved;
  });
}

/** Identity helper for typed host modules: `export const collections = [defineCollection({...})]`. */
export function defineCollection<Item extends CollectionItem>(definition: CollectionDefinition<Item>): CollectionDefinition<Item> {
  return definition;
}
