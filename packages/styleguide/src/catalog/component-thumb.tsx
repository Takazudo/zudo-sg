// Inline, server-rendered thumbnails for a host's `/components` catalogue
// (#540, moved into the engine package by #653).
//
// The catalogue page already has the story registry server-side, so it can
// call `story.render(...)` directly instead of booting a preview iframe per
// tile. That matters: a preview route boots a bundle that STATICALLY imports
// every story module, so N iframes would mean N browsing contexts each
// parsing the whole story set, all still alive after a full scroll. Rendering
// inline costs zero runtime, and the thumbnails land in the static HTML — the
// catalogue shows components with JavaScript disabled.
//
// WHY THE HTML GOES THROUGH A STRING
// A thumbnail is a SNAPSHOT, not a live component: it is `inert`, decorative,
// and shares its document with every other tile. Rendering to a string lets us
//   1. prefix every `id` (and every attribute that references one) per tile, so
//      tiles cannot collide — an id used by more than one story would silently
//      redirect `<label for>` (or similar) across tiles;
//   2. drop `<script>` blocks (a story may embed a `type="application/json"`
//      search index for its own enhancer), so no story can ever ship bytes
//      that execute on the catalogue;
//   3. drop `<symbol>` definitions nothing in that snapshot references. Id
//      scoping is local: a `<use href="#id">` only resolves when the
//      `<symbol>` lives inside the same tile, so hosts inline a shared sprite
//      into every story render. Retention is conservative — a symbol stays
//      when its own id or any id inside it is reachable, including through
//      another kept symbol, and ambiguous markup is left intact. Tiles that
//      never point at those symbols were copying the whole sprite into the
//      catalog page (enough, on a large host, to blow past a 25 MiB per-asset
//      deploy limit). A tile that really uses a large symbol still carries
//      its own copy.
// The scoping happens lazily, per slug, memoized in `thumbCache` below — a
// component thumbnail is computed once no matter how many times its tile
// re-renders (a static build renders the catalogue page once, so in practice
// this runs once per story anyway; the memo just keeps a second render, or a
// future dynamic caller, from re-rendering to a string twice).
//
// Framing (virtual viewport, scale, fit) lives in the package's `styles.css`;
// this module only supplies the per-tile geometry variable and the markup.

import type { Child } from "@takazudo/zfb/zudo-react";
import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import { renderToString as renderToStaticHtml } from "@takazudo/zfb/zudo-react/server";
import type { StoryControl } from "../stories/types.js";
import type { StoryEntry } from "../registry/registry.js";

/** Virtual-viewport width (CSS px) a thumbnail lays its component out at. */
export const THUMB_VIEWPORT_W = 720;

/**
 * Narrower virtual viewport for categories whose components are atoms — a
 * button or a paragraph laid out at 720px is a speck in the tile.
 */
export const THUMB_VIEWPORT_W_ATOM = 400;

/**
 * Categories that use the atom-scale virtual viewport. Category values are
 * plain strings (host-declared `categoryOrder`, ADR decision 5) — the engine
 * does not own a closed category union.
 */
export const ATOM_SCALE_CATEGORIES: readonly string[] = [
  "Typography",
  "Actions",
  "Feedback",
  "News",
  "Media",
  "Forms",
];

/**
 * Per-component opt-out to a static note, keyed by story slug. A component
 * earns an entry ONLY when it throws during the server render, needs a client
 * island to show anything at all, or escapes its tile; the value is the reason,
 * rendered in the tile so a reader never meets an unexplained blank.
 *
 * Intentionally empty by default — a host wires its own entries in only where
 * a real story needs the opt-out. `buildThumb` also falls back to this path on
 * a thrown render, so one broken story degrades to a labelled tile instead of
 * taking the whole catalogue build down.
 */
export const THUMB_OPT_OUTS: Readonly<Record<string, string>> = {};

/** Virtual-viewport width for a category's tiles. */
export function thumbViewportWidth(category: string): number {
  return ATOM_SCALE_CATEGORIES.includes(category)
    ? THUMB_VIEWPORT_W_ATOM
    : THUMB_VIEWPORT_W;
}

/**
 * The scale the package's `styles.css` applies, as a number: the tile's track
 * minimum over the virtual-viewport width.
 *
 * Deliberately has no runtime caller. The CSS owns the arithmetic — it computes
 * `--sg-thumb-scale` from the same two custom properties so the tile-size
 * control can change the track without re-rendering every thumbnail — and this
 * is the checkable mirror of it, which the contract test in `__tests__` pins
 * against both the CSS formula and TILE_SIZES.
 */
export function thumbScale(trackMin: number, viewportWidth: number): number {
  return trackMin / viewportWidth;
}

/** Seed render args from each control's declared default (as the preview does). */
function defaultsFromControls(
  controls: StoryControl[] | undefined,
): Record<string, unknown> {
  const args: Record<string, unknown> = {};
  for (const control of controls ?? []) args[control.prop] = control.defaultValue;
  return args;
}

/** Attributes whose value is one or more space-separated id references. */
const ID_REF_ATTRS = [
  "for",
  "form",
  "list",
  "headers",
  "aria-controls",
  "aria-labelledby",
  "aria-describedby",
  "aria-details",
  "aria-owns",
  "aria-activedescendant",
];

const SCRIPT_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const STYLE_RE = /<style\b[^>]*>[\s\S]*?<\/style>/gi;
const ID_ATTR_RE = /\s(id)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const ID_REF_ATTR_RE = new RegExp(
  `\\s(${ID_REF_ATTRS.join("|")})\\s*=\\s*(?:"([^"]*)"|'([^']*)')`,
  "gi",
);
const FRAGMENT_HREF_RE = /\shref\s*=\s*(?:"#([^"\s]+)"|'#([^'\s]+)')/gi;
const XLINK_HREF_RE = /\s(xlink:href)\s*=\s*(?:"#([^"\s]+)"|'#([^'\s]+)')/gi;
const FRAGMENT_URL_RE = /url\(\s*(["']?)#([^)"'\s]+)\1\s*\)/gi;

interface SymbolBlock {
  start: number;
  end: number;
  id: string | null;
  innerStart: number;
  innerEnd: number;
}

function tagNameBoundary(html: string, index: number): boolean {
  const ch = html[index];
  return ch === undefined || ch === ">" || ch === "/" || /\s/.test(ch);
}

function regionEquals(html: string, index: number, literal: string): boolean {
  return html.slice(index, index + literal.length).toLowerCase() === literal;
}

/** Index of the `>` that closes the tag starting at `start`, or -1. */
function findTagEnd(html: string, start: number): number {
  let quote: string | null = null;
  for (let i = start; i < html.length; i++) {
    const ch = html[i]!;
    if (quote) {
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === ">") return i;
  }
  return -1;
}

function quotedId(doubleId: string | undefined, singleId: string | undefined): string {
  return doubleId ?? singleId ?? "";
}

function readSymbolId(openTag: string): string | null {
  const match = new RegExp(ID_ATTR_RE.source, "i").exec(openTag);
  const id = quotedId(match?.[2], match?.[3]);
  return id.length > 0 ? id : null;
}

/**
 * Every top-level `<symbol>` span. Null when the markup is nested, unclosed,
 * or otherwise ambiguous — the caller then leaves the snapshot untouched
 * rather than deleting the wrong range. Nested symbols are legal SVG and
 * vanishingly rare in a sprite; refusing them is safer than guessing which
 * span to keep.
 */
function findSymbolBlocks(html: string): SymbolBlock[] | null {
  const blocks: SymbolBlock[] = [];
  const stack: { start: number; innerStart: number; id: string | null }[] = [];
  let i = 0;
  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) break;
    if (regionEquals(html, lt, "<!--")) {
      const end = html.indexOf("-->", lt + 4);
      if (end === -1) return null;
      i = end + 3;
      continue;
    }
    if (regionEquals(html, lt, "<![cdata[")) {
      const end = html.indexOf("]]>", lt + 9);
      if (end === -1) return null;
      i = end + 3;
      continue;
    }
    const isClose = regionEquals(html, lt, "</symbol") && tagNameBoundary(html, lt + 8);
    const isOpen =
      !isClose && regionEquals(html, lt, "<symbol") && tagNameBoundary(html, lt + 7);
    if (!isClose && !isOpen) {
      i = lt + 1;
      continue;
    }
    const tagEnd = findTagEnd(html, lt);
    if (tagEnd === -1) return null;
    if (isClose) {
      const frame = stack.pop();
      if (!frame || stack.length > 0) return null;
      blocks.push({
        start: frame.start,
        end: tagEnd + 1,
        id: frame.id,
        innerStart: frame.innerStart,
        innerEnd: lt,
      });
      i = tagEnd + 1;
      continue;
    }
    const openTag = html.slice(lt, tagEnd + 1);
    const id = readSymbolId(openTag);
    if (/\/\s*>$/.test(openTag)) {
      if (stack.length > 0) return null;
      blocks.push({
        start: lt,
        end: tagEnd + 1,
        id,
        innerStart: tagEnd + 1,
        innerEnd: tagEnd + 1,
      });
    } else if (stack.length > 0) {
      return null;
    } else {
      stack.push({ start: lt, innerStart: tagEnd + 1, id });
    }
    i = tagEnd + 1;
  }
  if (stack.length > 0) return null;
  return blocks;
}

function eachMatch(fragment: string, re: RegExp): RegExpStringIterator<RegExpExecArray> {
  return fragment.matchAll(new RegExp(re.source, re.flags));
}

function collectIds(fragment: string): string[] {
  const ids: string[] = [];
  for (const match of eachMatch(fragment, ID_ATTR_RE)) {
    const id = quotedId(match[2], match[3]);
    if (id) ids.push(id);
  }
  return ids;
}

function pushFragmentRef(
  refs: string[],
  doubleId: string | undefined,
  singleId: string | undefined,
): void {
  const id = quotedId(doubleId, singleId);
  if (id) refs.push(id);
}

/** Ids this fragment points at, via the same attributes `scopeThumbHtml` rewrites. */
function collectIdRefs(fragment: string): string[] {
  const refs: string[] = [];
  for (const match of eachMatch(fragment, ID_REF_ATTR_RE)) {
    const value = quotedId(match[2], match[3]);
    for (const part of value.split(/\s+/)) {
      if (part) refs.push(part);
    }
  }
  for (const match of eachMatch(fragment, FRAGMENT_HREF_RE)) {
    pushFragmentRef(refs, match[1], match[2]);
  }
  for (const match of eachMatch(fragment, XLINK_HREF_RE)) {
    pushFragmentRef(refs, match[2], match[3]);
  }
  for (const match of eachMatch(fragment, FRAGMENT_URL_RE)) {
    if (match[2]) refs.push(match[2]);
  }
  return refs;
}

/**
 * Remove `<symbol>` elements whose ids — and any id defined inside them —
 * nothing else in the snapshot can reach. A kept symbol's own references
 * count, including ones on its start tag (`fill="url(#shade)"`), so a sprite
 * icon used only through another kept symbol stays. Ambiguous markup is
 * returned unchanged.
 */
function pruneUnreferencedSymbols(html: string): string {
  if (!html.toLowerCase().includes("<symbol")) return html;
  const blocks = findSymbolBlocks(html);
  if (!blocks || blocks.length === 0) return html;

  const roots = new Set<string>();
  let cursor = 0;
  for (const block of blocks) {
    for (const ref of collectIdRefs(html.slice(cursor, block.start))) roots.add(ref);
    cursor = block.end;
  }
  for (const ref of collectIdRefs(html.slice(cursor))) roots.add(ref);

  const owners = blocks.map((block) => {
    const ids = new Set<string>();
    if (block.id) ids.add(block.id);
    for (const id of collectIds(html.slice(block.innerStart, block.innerEnd))) ids.add(id);
    return { block, ids };
  });
  const ownersById = new Map<string, typeof owners>();
  for (const owner of owners) {
    for (const id of owner.ids) {
      const list = ownersById.get(id);
      if (list) list.push(owner);
      else ownersById.set(id, [owner]);
    }
  }

  const keep = new Set<SymbolBlock>();
  const seen = new Set<string>();
  const stack = [...roots];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const hits = ownersById.get(id);
    if (!hits) continue;
    for (const owner of hits) {
      if (keep.has(owner.block)) continue;
      keep.add(owner.block);
      // The start tag is outside the inner HTML, but a kept symbol's
      // `fill`/`filter`/`mask` still has to keep the symbol it names.
      for (const ref of collectIdRefs(html.slice(owner.block.start, owner.block.innerStart))) {
        stack.push(ref);
      }
      for (const ref of collectIdRefs(html.slice(owner.block.innerStart, owner.block.innerEnd))) {
        stack.push(ref);
      }
    }
  }

  if (keep.size === blocks.length) return html;

  const parts: string[] = [];
  cursor = 0;
  for (const block of blocks) {
    parts.push(html.slice(cursor, block.start));
    if (keep.has(block)) parts.push(html.slice(block.start, block.end));
    cursor = block.end;
  }
  parts.push(html.slice(cursor));
  return parts.join("");
}

/**
 * Make one rendered story safe to inline alongside every other tile: strip
 * `<script>` and `<style>` blocks, drop `<symbol>` definitions nothing in the
 * snapshot references, and namespace every remaining id (and every reference
 * to one) under `prefix`, so intra-tile wiring — a `<label for>`, an
 * `aria-controls`, an SVG `url(#gradient)`, a `<use href>` — keeps working
 * while nothing leaks across tiles.
 *
 * `<style>` is stripped for two independent reasons, either of which alone
 * would justify it. It is invalid here: `<style>` is metadata content, so
 * html-validate rejects it under a `<div>` (`element-permitted-content`). And
 * it is *global*: a story-only rule pinning something to its own frame would,
 * inlined verbatim, apply to the whole catalogue page rather than just the
 * tile that carries it. Nothing is lost: the tile's `transform` already
 * establishes a containing block, which is what actually keeps
 * fixed-position content inside its own box here.
 *
 * A `<symbol>` stays when its own id, or any id defined inside it, is
 * reachable from outside the symbols (or from another kept symbol). Paint
 * servers tucked inside an otherwise unused sprite are kept when the tile
 * points at them. Symbols are removed before ids are prefixed, so the
 * references and the definitions that survive still name each other.
 *
 * Attribute-shaped text inside a component's own *content* (a code sample that
 * literally prints ` id="…"`) would be rewritten too. That is cosmetic in a
 * decorative snapshot.
 */
export function scopeThumbHtml(html: string, prefix: string): string {
  const scopeRefList = (value: string): string =>
    value
      .split(/\s+/)
      .filter(Boolean)
      .map((ref) => `${prefix}${ref}`)
      .join(" ");

  const pruned = pruneUnreferencedSymbols(
    html.replace(SCRIPT_RE, "").replace(STYLE_RE, ""),
  );

  return pruned
    .replace(
      new RegExp(ID_ATTR_RE.source, ID_ATTR_RE.flags),
      (
        _match,
        name: string,
        doubleId: string | undefined,
        singleId: string | undefined,
      ) => {
        const quote = doubleId !== undefined ? '"' : "'";
        return ` ${name}=${quote}${prefix}${quotedId(doubleId, singleId)}${quote}`;
      },
    )
    .replace(
      ID_REF_ATTR_RE,
      (
        _match,
        attr: string,
        doubleValue: string | undefined,
        singleValue: string | undefined,
      ) => {
        const quote = doubleValue !== undefined ? '"' : "'";
        return ` ${attr}=${quote}${scopeRefList(quotedId(doubleValue, singleValue))}${quote}`;
      },
    )
    .replace(
      FRAGMENT_HREF_RE,
      (_match, doubleId: string | undefined, singleId: string | undefined) => {
        const quote = doubleId !== undefined ? '"' : "'";
        return ` href=${quote}#${prefix}${quotedId(doubleId, singleId)}${quote}`;
      },
    )
    .replace(
      XLINK_HREF_RE,
      (
        _match,
        name: string,
        doubleId: string | undefined,
        singleId: string | undefined,
      ) => {
        const quote = doubleId !== undefined ? '"' : "'";
        return ` ${name}=${quote}#${prefix}${quotedId(doubleId, singleId)}${quote}`;
      },
    )
    .replace(
      FRAGMENT_URL_RE,
      (_match, quote: string, id: string) => `url(${quote}#${prefix}${id}${quote})`,
    );
}

/** Per-tile id namespace. Story slugs are unique by construction. */
export function thumbIdPrefix(slug: string): string {
  return `sgt-${slug}-`;
}

type Thumb = { kind: "html"; html: string } | { kind: "note"; reason: string };

function buildThumb(entry: StoryEntry): Thumb {
  const optOut = THUMB_OPT_OUTS[entry.slug];
  if (optOut) return { kind: "note", reason: optOut };

  // `variants[0]` is the first-AUTHORED story, and its export name is read from
  // the registry — never assumed to be "Default", which many components have
  // no such export for.
  const variant = entry.variants[0];
  if (!variant) return { kind: "note", reason: "No variants declared" };
  try {
    // Run story setup inside its own renderer scope, including stories that
    // allocate signals or register lifecycle cleanup during setup.
    function StorySnapshot(): Child {
      return variant!.story.render(defaultsFromControls(variant!.story.controls));
    }
    const html = renderToStaticHtml(<StorySnapshot />);
    return { kind: "html", html: scopeThumbHtml(html, thumbIdPrefix(entry.slug)) };
  } catch (error) {
    return {
      kind: "note",
      reason: `Preview unavailable: ${(error as Error).message}`,
    };
  }
}

/**
 * Per-slug memo. Populated lazily on first render — the engine has no access
 * to a host's full story list up front (that would be a `@/`-style host
 * import), so unlike the old host-owned module this cannot warm the whole
 * cache eagerly at import time. A host that renders every `ComponentThumb`
 * once per build (the catalogue page's normal use) gets the same effective
 * behavior: each thumbnail is still computed exactly once.
 */
const thumbCache = new Map<string, Thumb>();

function getThumb(entry: StoryEntry): Thumb {
  const cached = thumbCache.get(entry.slug);
  if (cached) return cached;
  const thumb = buildThumb(entry);
  thumbCache.set(entry.slug, thumb);
  return thumb;
}

export interface ComponentThumbProps {
  entry: StoryEntry;
}

/**
 * One tile's thumbnail slot. `aria-hidden` + `inert` keep the snapshot out of
 * the accessibility tree AND out of the tab order — a catalogue page renders a
 * lot of focusable controls this way, and focusable content inside an
 * `aria-hidden` subtree is an accessibility defect, not just noise.
 */
export function ComponentThumb({ entry }: ComponentThumbProps): JSX.Element {
  const thumb = getThumb(entry);
  const viewportWidth = thumbViewportWidth(entry.meta.category);

  return (
    <div
      class="sg-thumb"
      data-sg-preview-scope
      aria-hidden="true"
      inert
      style={
        viewportWidth === THUMB_VIEWPORT_W
          ? undefined
          : `--sg-thumb-vw-n: ${viewportWidth}`
      }
    >
      {thumb.kind === "note" ? (
        <p class="sg-thumb-note">{thumb.reason}</p>
      ) : (
        <div
          class="sg-thumb-inner"
          rawHtml={thumb.html}
        />
      )}
    </div>
  );
}
