# `@takazudo/zudo-sg`

The zudo-sg **styleguide engine** — an installable package that gives a
[`@takazudo/zfb`](https://www.npmjs.com/package/@takazudo/zfb) +
[`@takazudo/zudo-doc`](https://www.npmjs.com/package/@takazudo/zudo-doc) host
a component catalog, story registry, preview iframe, code panel, and design
token dashboards, built and shipped the same way `@takazudo/zudo-doc` itself
is. This repository ([`Takazudo/zudo-sg`](https://github.com/Takazudo/zudo-sg))
dogfoods the engine as its own styleguide host — see
`docs/adr/styleguide-engine.md` there for the full seam contract.

## What it gives a host

- Package-owned routes — `/components`, `/components/[slug]`,
  `/components/preview`, `/tokens` — injected into the host's zfb build via
  `@takazudo/zudo-sg/plugins/routes` (mirrors `@takazudo/zudo-doc`'s own
  route-injection seam).
- A `zudo-sg` CLI: `gen-registry [--check]`, `new-component <name> --category
  <c> [--nested] [--skip-barrel]`, `gen-token-manifest [--check]`, all driven
  by a host `zudo-sg.config.mjs`.
- A story-authoring contract (`@takazudo/zudo-sg/stories`): `StoryMeta`,
  `Story<P>`, `StoryControl<P>`, `StoryModule`, `defineStory`. Categories are
  open, host-ordered data (`categoryOrder: string[]`), never a closed type.
- A standalone preview stylesheet compiler
  (`@takazudo/zudo-sg/plugins/preview-css`) that invokes the host-installed
  `zfb css` command with the composed wind config and component sources, then
  scopes the output under `:root[data-sg-preview-doc]` so it coexists with the
  host's global stylesheet.
- Generated wind manifest and chrome styles (`@takazudo/zudo-sg/wind.json`,
  `@takazudo/zudo-sg/styles.css`) so zfb includes the catalog's utility
  candidates without depending on the host's source scan.
- Token dashboards and a preview design-token panel, driven by a
  `gen-token-manifest`-produced manifest.
- Opt-in compact collections (`/collections/[collection]`) for project assets
  such as icons, glyphs and swatches, without a story or route per item.

## Catalog thumbnails and shared SVG sprites

A module-mode catalog tile is a server-rendered snapshot of the first story
variant, inlined into `/components` with no client JavaScript. The snapshot
shares one document with every other tile, so the engine prefixes every `id`
and every local reference to one (`href="#…"`, `xlink:href="#…"`, `url(#…)`,
and the usual id-reference attributes). That resolution is **local to the
tile**. A `<use href="#logo">` paints only when the matching `<symbol>` is
inside the same snapshot. An external sprite URL (`sprites.svg#logo`,
`/img/sprite.svg#logo`, `https://cdn.example/s.svg#logo`, `url(sprites.svg#id)`)
is not a local id: it is left exactly as authored and does not keep or
rewrite a same-named symbol in the tile.

Hosts that share one SVG sprite often inline the whole sprite into every
story render, because that is what makes `<use>` resolve inside a tile. The
engine then **drops `<symbol>` definitions nothing in that snapshot can
reach**, before prefixing the ids that remain. Retention is conservative:

- a symbol stays when its own id is referenced, or when any id defined inside
  it is referenced (a gradient or a `<g>` nested in the sprite);
- a reference inside a kept symbol counts, so an icon used only through
  another symbol, or a paint server that lives in a second symbol, stays;
- every copy of a duplicated id stays when that id is referenced;
- unclosed tags, nested `<symbol>` elements, and unclosed comments or CDATA
  are left unchanged rather than deleting an ambiguous range.

References that survive still have to resolve inside the same tile. The
prefix is per story slug, so two tiles that both use `id="logo"` do not
point at each other.

Pruning removes copies no tile uses. It does not hoist one shared `<symbol>`
for the whole page. **Each tile that actually references a large symbol still
embeds its own copy**, because the prefixed id would not match a single
page-level definition. Six tiles that all draw a 170 KiB mark still pay for
six copies. The saving is the tiles that only carried the sprite so the
document would contain it.

## Compact collections

Use a collection to answer “Where does this project use this asset?” A short
list of adopted icons, marks or swatches belongs beside the component stories.
Keep package discovery in the upstream catalog. There is no automatic scan.

Add this field to the host config you pass to `withZudoSg`. Hosts that omit it
get no collection pages, cards or sidebar entries.

```js
// zudo-sg.config.mjs
export default {
  // Keep your existing host settings here.
  collections: { module: "./src/styleguide/collections.tsx" },
};
```

```tsx
// src/styleguide/collections.tsx
import { defineCollection } from "@takazudo/zudo-sg/collections";
// Reuse your component's import from any icon package, or a local SVG wrapper.
import { SearchIcon } from "../ui/icons";

export const collections = [
  defineCollection({
    slug: "icons",
    title: "Project Icons",
    explorer: false,
    items: [
      {
        id: "search",
        label: "Search",
        group: "Header",
        description: "Opens the search field beside the account menu.",
        reference: { label: "Header story", href: "/components/header" },
        Icon: SearchIcon,
      },
    ],
    render: ({ Icon }) => <Icon />,
  }),
  defineCollection({
    slug: "marks",
    title: "Form marks",
    explorer: false,
    items: [
      {
        id: "required",
        label: "Required field",
        description: "Follows the email label on the contact form.",
        glyph: "*",
      },
    ],
    render: ({ glyph }) => <span>{glyph}</span>,
  }),
];
```

Adapt the import and story path to your project. Run `pnpm dev`, open
`/components` and follow the collection card or sidebar link. Check
`/collections/icons#item-search` and the linked story. To add an asset,
append an item with a unique stable ID, a human name, its artwork and a short
placement note. Keep that ID when editing the label. Remove the item and any
unused import when the last consumer goes away. Remove the definition when
its list would be empty.

- Use `group` and optional `groupOrder` for semantic sections. A description
  or reference switches the grid to captions with wrapping notes. Labels,
  notes and references render on the server. `altLabels` accepts entries
  such as `{ lang: "ja", text: "検索" }`.
- Set `reference: { label, href }` on an item for a consumer or source and
  on the collection for a design library. Use a site path starting with
  `/` (the engine prefixes the configured base) or an absolute HTTPS URL.
- The host renders decorative, non-interactive artwork at build time. Return
  JSX, trusted static `{ html }` or `null` to omit an item in a variant.
  Keep untrusted data out of raw HTML. See `fixtures/descriptor-host` in
  the repository for a framework-free color swatch example.
- For short lists, `explorer: false` keeps only native links, including the
  focusable `#item-<id>` anchors. By default the explorer adds search over
  labels, notes and keywords, group filters, size controls, arrow-key
  navigation and a details panel. Search and selection survive reloads in
  `?q=` and the fragment. Without JavaScript the listing still works.
- Existing `variants`, `defaultVariant`, `gridSizes`, `defaultGridSize`,
  `inspectSizes`, `previewCount` and `snippets` remain supported.
  Snippets substitute `{id}`, `{variant}` and `{collection}`. The default
  variant uses the bare collection path and each other variant adds a URL
  segment. Set `routes.collection` to a pattern containing `[collection]`
  once or to `false` to disable the route.

**Migrating the demo gallery.** Replace bookmarks to the root demo's
`/collections/zudo-icons/` and its family pages with `/collections/icons/`
for project usage or the [Zudo Icons browser](https://zudo-icons.zudolab.dev/browse/fine-line/?icon=brush)
for discovery. The old demo paths now return the site's 404. A host that
copied the demo can keep its own slug, replace registry enumeration with
explicit imports and items, and remove unused family variants and metadata.
No route changes are required for other hosts.

## Host-owned token vocabulary

`tokens.spec` is optional. Without it, `gen-token-manifest` keeps the historical
UI token vocabulary and the five legacy arrays. With it, the supplied spec
**replaces** that vocabulary: omitted categories produce no rows. Each category
(`palette`, `color`, `spacing`, `font`, `size`) is an ordered array of groups;
each group has `id`, `label`, `tokens`, and optional `preview` / `previewBase`.
Every token names a declared `cssVar`; optional `id`, `label`, `control`, `step`,
`unit`, `units`, `options`, `readonly`, `pill`, `note`, and `valueKind: "number"`
provide metadata. `note` stays in the generated module; zdtp has no per-row
note field, so it is not displayed in the panel. The generated module still exports the five familiar
arrays, plus `UI_TOKEN_GROUPS` for custom specs. The engine's injected `/tokens`
route and preview panel consume the same groups. Existing five-array modules
remain valid without metadata.

```js
// zudo-sg.config.mjs — CSS files must declare every listed variable.
tokens: {
  cssFiles: ["./src/styles/tokens.css", "./src/styles/colors.css"],
  manifestOut: "./src/styleguide/token-manifest.ts",
  spec: {
    palette: [{ id: "brand", label: "Brand", tokens: [
      { cssVar: "--brand-100" }, { cssVar: "--brand-500", readonly: true },
    ] }],
    color: [{ id: "surface", label: "Surfaces", tokens: [
      { cssVar: "--surface-canvas", control: "text" },
    ] }],
    spacing: [{ id: "inset", label: "Inset", preview: "bar", tokens: [
      { cssVar: "--space-inline", step: 0.125, unit: "rem", units: ["rem", "px"] },
    ] }],
    font: [{ id: "leading", label: "Leading", preview: "line-height",
      previewBase: "--type-body", tokens: [
        { cssVar: "--type-leading", valueKind: "number", step: 0.1 },
      ] }],
    size: [{ id: "corners", label: "Corners", preview: "radius", tokens: [
      { cssVar: "--corner-card", step: 0.125, unit: "rem" },
    ] }],
  },
},
```

The supported preview/kind pairs are `size`, `bar`, and `radius` with lengths;
`line-height` with numbers; `family` with text; `weight` with select options or
unitless numbers; and `duration` with `ms`/`s` lengths or numbers. `previewBase`
requires `line-height` and an existing CSS variable. Omit preview for ordinary
rows. Palette colors use their explicit CSS names, including sparse ramps and
unrelated prefixes; custom groups use generic panel tabs. Values such as
`light-dark()` and `var()` remain raw CSS expressions in the manifest.

The parser reads literal custom-property declarations in the configured CSS
files. It does not follow CSS imports or evaluate expressions. Conflicting
repeat declarations, invalid or duplicate effective IDs/names, unsupported
preview/control combinations, and missing references fail generation before
writing output. Run `pnpm gen-token-manifest` after changing CSS or the spec,
then `pnpm gen-token-manifest --check` in CI. The complete foreign configuration lives in `fixtures/foreign-tokens/`. The packed foreign-host
proof is `node scripts/verify-styleguide-install.mjs` from
this repository (a guarded heavy check). It installs the packed tarball with
pinned peers outside the workspace, builds at `/styleguide/`, checks the
default, custom-collision, and outside-namespace configurations, and runs
browser checks for early preview-panel clicks plus the rendered identity
inside detail-page iframes.

### Scoped CSS declarations

The default `tokens.mode` is `"strict"`. Set it to `"scoped"` in the shared
CLI and `withZudoSg` configuration to keep conditional declarations. For
example, use this synthetic `layout.css` with the following `tokens` entry.

```css
:root { --space-gap: .5rem; --space-paragraph: 1em; }
.small { --space-gap: .25rem; }
.sample { display: grid; gap: var(--space-gap); }
```

```js
tokens: {
  mode: /** @type {const} */ ("scoped"),
  cssFiles: ["./layout.css", "./layout.css"],
  manifestOut: "./src/styleguide/token-manifest.ts",
  spec: {
    spacing: [
      { id: "ui", label: "UI", tokens: [{ cssVar: "--space-gap", unit: "rem" }] },
      { id: "prose", label: "Prose", tokens: [{ cssVar: "--space-paragraph", unit: "em" }] },
    ],
  },
},
```

Regenerate the manifest. Import `UI_TOKEN_VARIANTS` from the generated file
and `TokenVariant` from `@takazudo/zudo-sg/config`. The array lists selected
declarations in file order, with zero-based `order` and one-based
`source.line` and `source.column` in project-relative `source.file`. Both
inputs are searched for each name. Repeating a file reads its declarations
once. Each row preserves `cssVar`, `value`, `important`, `selector`,
`parentSelectors`, outermost-first `atRules`, `layer`, `category`, `group`
and `readonly`. Identical repeats in the same scope retain the first location.
Nested named layers and their dotted spelling share a scope. A repeat in
`@layer base.ink` matches one in `@layer base { @layer ink { … } }` under the
same conditions. Anonymous layers stay distinct. Different values or priorities
in the same scope fail generation. Unselected names are
omitted. The parser does not evaluate selectors or predict the cascade.

The five arrays contain only unconditional, literal `:root` defaults. Names
without one appear only in the variants list on `/tokens`. Multiple scopes,
important declarations and host read-only flags prevent preview edits.
The name-based dev Apply endpoint stays off for scoped manifests. Custom
consumers should pass `variants: UI_TOKEN_VARIANTS` alongside the five arrays
and groups for dashboards, and alongside `tabs` to `createPreviewTokenPanelConfig`.
Direct manifest serialization preserves scoped variants even if groups are omitted.

The built-in and external preview receivers honor the catalog frame's policy
on both apply and clear. A read-only tab item also locks that CSS name, even
when its declaration alone would permit edits. Standalone external hosts
outside the catalog should pass `{ variants: UI_TOKEN_VARIANTS, tabs }` with
their other `createExternalPreviewRuntime` options. Local restrictions and
catalog restrictions both apply across fixture resets.

The public `@takazudo/zudo-sg/preview` entry works without a zfb plugin.
The configured detail route passes a compact `tokenPolicy` to the workbench.
Custom hosts rendering `DetailWorkbench` or `VariantFrame` directly can use
`buildFrameTokenPolicy({ tabs, variants })` from `@takazudo/zudo-sg/token-tweak`
for that prop. Scoped frames allow only writable token names. Strict frames
exclude names marked read-only on a tab.

Use `readEffectiveToken(element, "--space-gap")` from
`@takazudo/zudo-sg/token-dashboard` to read the computed custom property
on a real element. Pass `"row-gap"` as a third argument to inspect its
consuming property on a `.sample` grid. With a 16px root, a grid outside
`.small` reports 8px and one inside reports 4px. The dashboard refresh button
samples its own document. Use the target element from each preview for
subtree measurements.

## Framework scope

Module-mode stories use zfb's zudo-react runtime. Hosts using another
framework can use descriptor mode with an external preview document; see the
ADR's "Framework scope" decision. The `/tokens` dashboard mounts zdtp's
zudo-react widget through an engine-owned adapter, sharing the host's
`@takazudo/zfb` runtime; neither the engine nor the host depends on Preact.

## Quick start with the initializer

For a new host, use the pnpm initializer:

```sh
pnpm create zudo-sg@latest my-styleguide
cd my-styleguide
pnpm install
pnpm gen-registry
pnpm gen-token-manifest
pnpm dev
```

It copies a private starter with three example zudo-react components, stories,
token CSS, a preview entry, and the zfb/zudo-doc composition already wired.
The CLI prints the same next steps after scaffolding.

`new-component` emits stories that import their `StoryMeta` and `Story` types
from `@takazudo/zudo-sg/stories`. Generated components compose their classes
locally, so a host does not need to add a demo-specific `cx` helper.

`gen-registry` bootstraps a missing or whitespace-only `registryOut` and its
parent directories, so a new host does not need to create a marker-only seed
file by hand. A non-empty registry without generated markers is rejected to
protect hand-authored content. `gen-registry --check` reports missing or empty
output as drift and never writes it.

## Installation

```sh
pnpm add @takazudo/zudo-sg@latest @takazudo/zfb@^10.2.0 @takazudo/zfb-md-wasm@^10.2.0 @takazudo/zfb-runtime@^10.2.0 @takazudo/zudo-doc@^19.3.1 @takazudo/zdtp@^0.12.0 @codemirror/commands@^6.10.4 @codemirror/lang-markdown@^6.5.0 @codemirror/language@^6.12.4 @codemirror/state@^6.7.1 @codemirror/view@^6.43.8 diff@^9.0.0 katex@^0.19.1 zod@^4.3.6
```

The engine peers are `@takazudo/zfb ^10.2.0`, `@takazudo/zudo-doc ^19.3.1`,
`@takazudo/zdtp ^0.12.0`, and the one CodeMirror stack the code panel shares
through `@takazudo/zudo-editor`: `@codemirror/commands ^6.10.4`,
`@codemirror/lang-markdown ^6.5.0`, `@codemirror/language ^6.12.4`,
`@codemirror/state ^6.7.1`, and `@codemirror/view ^6.43.8`. The engine does
not depend on CodeMirror or Lezer directly. Install those five peers on the
host. If the lockfile ends up with a second copy of one of them, see
[Duplicate CodeMirror or Lezer copies](#duplicate-codemirror-or-lezer-copies).
zudo-doc 19.0.0 requires Node.js 26.15.0 or newer,
and this engine and its generated hosts pin Node.js 26.15.0 (`>=26.15.0 <27`).
zudo-doc requires KaTeX `^0.18.2 || ^0.19.0`. The former zudo-doc 6.2.0 /
Node.js 22 option was retired with zfb 5. `@takazudo/zdtp` is required:
the injected `/tokens` route loads its dashboard through the engine-owned
adapter, which calls zdtp's `mountTokenDashboard` on the host's
zudo-react runtime. The engine has no Preact dependency. The
`@takazudo/zfb-md-wasm`, `@takazudo/zfb-runtime`, `diff`, `katex`, and `zod`
entries are prerequisites inherited from zfb/zudo-doc; zudo-doc's published
route dist imports `diff` and `katex` even when those features are disabled
(see [zudolab/zudo-doc#4206](https://github.com/zudolab/zudo-doc/issues/4206)).
The host renders components with zudo-react and compiles preview utilities with
zfb's zudo-wind compiler. The command above reproduces the full fixture
dependency set.

Keep the `tokens` block in `zudo-sg.config.mjs`: the initializer's config
typing treats it as required, and `gen-token-manifest` needs its two CSS paths
and `manifestOut` to populate the `/tokens` dashboards. Manual adopters should
also retain `@takazudo/zdtp`, `diff`, and `katex`; they are required host
dependencies, not optional extras.

## Duplicate CodeMirror or Lezer copies

The Code panel needs one installed copy of each CodeMirror and Lezer package. An old
lockfile can keep two, such as `@lezer/common` 1.5.2 and 1.5.7, even after you upgrade
the engine.

Engine versions after 0.16.6 handle this for you. When the Code panel would load two
copies, `zfb build` and `zfb dev` use one copy for every import in the host, and print a
line about each package:

```text
@lezer/common is installed 2 times (1.5.2, 1.5.7). This build uses 1.5.7 for every import. Run `pnpm dedupe` (or `npm dedupe`) to keep one copy.
```

You can ignore that line, or run the command to clean up the lockfile.

Three cases need a change from you:

- **The Code panel has no TSX or CSS colors, on engine 0.16.6 or older.** The browser
  console shows a CodeMirror plugin error that ends in `is not iterable`. Run
  `pnpm dedupe` in the host and rebuild, or upgrade the engine.
- **A warning says that no copy satisfies every version range.** The host, or a package
  in it, asks for a version that the others cannot use. The engine then changes nothing,
  and the Code panel can lose highlighting or stop working. The warning lists who asks
  for which version. Align those versions, or run `pnpm dedupe`.
- **zfb stops with an alias conflict that names `@takazudo/zudo-sg/plugins/routes`.**
  Another plugin in the host aliases the same CodeMirror or Lezer package. Remove that
  alias.

This works in zfb hosts whose `node_modules` folder is installed by pnpm 12 or npm. It
does not cover Yarn Plug'n'Play.

## Composing it into a host

```ts
import { defineConfig } from "zfb/config";
import { zudoDoc } from "@takazudo/zudo-doc/config";
import { withZudoSg } from "@takazudo/zudo-sg/config";

export default defineConfig(
  withZudoSg(
    zudoDoc({
      /* ... */
    }),
    {
      componentsRoots: [{ dir: "./src/components", importBase: "@/components" }],
      registryOut: "./src/styleguide/sg-registry.ts",
      uiPackageName: "@your-scope/ui", // optional: usage snippets and catalog labels
      previewStyles: "./src/styles/preview-entry.css",
    },
  ),
);
```

`withZudoSg` merges the engine's plugins and collections after the zudo-doc
preset's own. When the zudo-doc preset has an empty `headerNav`, it also adds
the engine-owned Components and Design Tokens links and the standard search
control. Any non-empty host navigation stays authoritative; set
`chromeDefaults: false` in the second argument to keep an intentionally empty
header. The engine requires `packageOwnedRoutes: true` on the host (its
routes import zudo-doc's route-context virtual modules). On the engine's zfb
peer floor (10.2.0) nothing else is needed: `zfb dev` seeds its island
scanner from the injected routes. `@takazudo/zudo-sg/islands` remains
exported as a side-effect module that statically imports every engine
island — importing it once from a host `pages/` file is optional and
harmless (it was required before zfb 2.18.0).

`uiPackageName` is optional. When set, it names the package used in generated
usage snippets and catalog labels; when omitted, scaffolded usage snippets
import the component from its own relative module. The generated registry's
`StoryModule` type always comes from `@takazudo/zudo-sg/stories`.

If a host calls `createRegistry()` directly, pass the same `routes` overrides
used by `withZudoSg()`. The default preview endpoint occupies the detail URL
for the slug `preview`, so a story titled “Preview” gets `preview-2`. Custom
preview endpoints within the detail route pattern are reserved the same way;
endpoints outside that pattern do not change story slugs.

Full option shape, virtual modules, and every locked constant:
`docs/adr/styleguide-engine.md` in this repository.

### Host styles

Add `src/styles/global.css` to the host; zfb discovers it automatically
(`styles/global.css` takes precedence if both exist). The initializer ships
this entry already. Use this import order, replacing `ui-tokens.css` with
your own token stylesheet as needed:

```css
@layer zw-reset, zd-flow;
@import "@takazudo/zudo-doc/theme.css";
@import "./ui-tokens.css";
/* Add your component package stylesheet here. */
@import "@takazudo/zudo-doc/content.css";
@import "@takazudo/zudo-doc/features.css";
@import "@takazudo/zudo-doc/page-loading.css";
@import "@takazudo/zdtp/dashboard/styles.css";
@import "@takazudo/zudo-sg/styles.css";
```

### Three token worlds and the engine override hook

The host contains three independent color-token worlds:

- zudo-doc's `--zd-*` roles style the documentation shell and doc chrome.
- zudo-sg's raw `--sg-*` roles style the catalog engine chrome.
- The host component library owns its own `:root` color tokens, usually the
  `--color-*` semantic roles used by previews.

The engine's eleven public chrome roles are `--sg-bg`, `--sg-fg`, `--sg-surface`,
`--sg-surface-2`, `--sg-border`, `--sg-border-strong`, `--sg-muted`, `--sg-accent`,
`--sg-on-accent`, `--sg-focus`, and `--sg-success`. They are plain properties in a
zero-specificity `:where(:root)` block, not an engine color tier. zudo-doc 6's
`theme.css` supplies package token values without resetting host `--color-*`
properties; the engine's raw `--sg-*` namespace remains separate.

Override engine chrome from the host with an ordinary, unlayered root rule:

```css
:root {
  --sg-border: oklch(0.72 0.02 65);
}
```

The zero-specificity defaults make this hook order-independent. Keep it unlayered when
using cascade layers. If the host used bare `--color-border` to theme engine chrome,
migrate that declaration to `--sg-border` (and use the matching `--sg-*` role for each
other chrome color). Bare `--color-border` remains a valid host component token, but it
no longer controls zudo-sg chrome.

The code panel's editor surface has its own sixteen `--sg-code-*` roles (background,
foreground, gutter, active line, selection, cursor, and the syntax token colors), themed
the same order-independent way. Their `light-dark()` defaults hold WCAG AA (≥ 4.5:1)
contrast and follow the host's `color-scheme`; any override must preserve that contrast.
`SourceEditor`'s `extensions` prop lets a host mounting the editor directly pass its own
CodeMirror extensions, which win over the engine's theme extension — it's read once at
mount, so change it by remounting with a new `key`. `CodePanel` doesn't expose this prop,
since island props must be JSON-serializable. See
[Tokens and preview CSS](../../src/content/docs/architecture/tokens-and-preview-css.mdx)
for the full token list and override example.

Declare host tokens as ordinary `:root` custom properties and map utilities to
those live variables in `wind.tokens`. Pass the host's `wind` configuration in
the preset fragment given to `withZudoSg()`. The helper deep-merges engine tokens
with explicit host entries last, preserves host source controls, and registers
`@takazudo/zudo-sg/wind.json` automatically. Hosts need no manual manifest import.
The defaults declare sm/md/lg/xl at 640/768/1024/1280px, strict compilation,
`dark: false`, `reset: "owned-v1"` and utilities placed before authored CSS.

Keep utility overrides and engine styles unlayered. The `zw-reset` layer precedes
`zd-flow`; the dashboard stylesheet belongs after zudo-doc content CSS.
Configure consumer source roots in `wind.sources`; the engine manifest covers
only engine utility candidates.

`previewStyles` remains an independent CSS entry containing your component
tokens and authored component styles. The preview plugin invokes the host's
installed `zfb css` with composed wind configuration and component roots, then
scopes token roots to `:root[data-sg-preview-doc]`. CSS imports and component
source changes refresh without a restart. Host config or imported token-config
changes require zfb config reload/restart so the snapshot contains fresh data.
This token precedence rule does not isolate every host stylesheet selector.

## Optional React adapter

Native zudo-react stories remain the default. An external React project can
use `@takazudo/zudo-sg-react` for typed stories and lifecycle management and
`@takazudo/zudo-sg-vite` for static discovery, development and builds. Both
are separate packages. Use locally packed builds until they are released.
See the [Astro guide](https://github.com/Takazudo/zudo-sg/blob/main/doc/src/content/docs/getting-started/astro-react.mdx)
for the initializer, migration from a custom host and deployment under a
subdirectory. Existing external-v1 hosts can keep their own renderers.

## External runtime contracts

The public leaf modules `@takazudo/zudo-sg/preview/external-runtime` and
`@takazudo/zudo-sg/registry/external-catalog` contain renderer-free types and
validators. They can be imported in Node/SSR without a browser. React,
ReactDOM, fixture loaders and component closures belong only in the host's
separately built same-origin preview document. The engine shell and catalog
stay zudo-react, and so does the zdtp dashboard adapter.

These contracts are additive. `preview/messages` remains import-free and
continues accepting legacy messages with no `v` and current `v: 1` messages.
The strict extension uses **both** `v: 1` and `runtimeVersion: 1`; it does not
reinterpret legacy messages. `ExternalRuntimeMode` is `"legacy" |
"external-v1"`. Select strict mode at the parent boundary before the first
message: a strict frame must never fall back to an identity-less legacy ready,
including during startup. `hasExternalRuntimeMarker()` also lets a legacy
receiver identify and reject malformed extension traffic instead of treating
it as legacy. Configure `externalPreview: { url: "/frame/", runtime:
"external-v1" }` to select strict mode in the injected detail route. Direct
`VariantFrame` and `DetailWorkbench` users pass `runtime="external-v1"`.
Omitting it preserves legacy module/vanilla behavior.

Import `createExternalPreviewRuntime` from `@takazudo/zudo-sg/preview/runtime`
inside your external document's entrypoint. Pass `mount` (the renderer-owned
`ExternalFixtureMount`), optional `initialProps`, and `fullReset: true` when
that fixture supports disposal/remount. Optional `target`, `identity`,
`onTheme` and `measureHeight` customize the document, query identity, host
theme side effects and height measurement. The function installs the strict
receiver and token receiver, mounts the fixture, and returns a controller;
importing the module alone installs nothing.

`controller.getSnapshot()` returns copied `{identity, ready, error}` state.
`controller.whenStable()` waits for the committed mount, queued prop updates
and optional fixture stability barrier, then returns the actual runtime
identity. It rejects errors, disposal/reset or props changes during the wait;
capture adapters can retry a changed fixture explicitly. Standalone top-level
capture documents receive a local session identity and emit no parent
messages. A host may expose its controller to its own capture adapter; the
engine installs no global capture object. `reportError`, `reportHeight` and
idempotent asynchronous `dispose` complete the controller API.
Explicit `dispose()` rejects if fixture cleanup fails. Cleanup failures also
reach the optional `onCleanupError` callback (default: `console.error`),
including late cancelled mounts and page unload; they never replace a newer
fixture's error state. Page unload consumes the already reported rejection.
Returning to a disposed document from the browser back/forward cache reloads
that document once to create fresh resources and identity. Explicit disposal
removes this restoration listener as well.

### Identity, readiness and ordering

The parent sends `sg:requestReady` with `slug`, `variant`, and a fresh
`sessionId` challenge, plus the two version fields. Create a new unpredictable
session on iframe load and variant navigation, invalidate previous readiness,
height, document binding and errors, and retain the latest host state. A
same-URL reload requires this transition too: `contentWindow` can retain the
same WindowProxy after its document changes.

The document creates its own unpredictable `documentId`. Its committed
`sg:ready` echoes the challenge and adds `generation: 0`, `sequence`, and
`capabilities: { fullReset: boolean }`. A ready means the fixture mounted and
committed successfully, not merely that message listeners exist. A repeated
request re-announces the same committed document without remounting it. A
mount/import failure sends `sg:runtimeError` instead of successful ready.

All document-bound messages carry the exact
`{slug, variant, sessionId, documentId, generation}` identity and a
nonnegative safe-integer `sequence`. Sequence counters are independent per
sender and per session/generation. Validate the complete message, exact
same-origin and source window, current identity, and then monotonically
increasing sequence **before** mutating state or advancing the receive
watermark. `isExternalRuntimeMessageEvent()`,
`matchesExternalRuntimeIdentity()` and `isNewExternalRuntimeSequence()` are
separate pure checks; none maintains hidden state. Initialize a receive
watermark to `-1`. Reject opaque `"null"` origins and unknown/null sources.

A parent may initially bind a document from a valid ready or error answering
its current challenge and expected generation. Once bound, another document
cannot replace it without a new host session. Only an acknowledged full
reset can advance generation. A stale ready/error/height or malformed
high-sequence message must not affect the active document or its watermark.
Duplicate readiness may replay current snapshots, but cannot reset a fixture.

### Updates, resets, errors and resource ownership

`sg:updateProps` contains a complete `SerializableProps` snapshot that replaces
previous control overrides. `isSerializableProps()` accepts finite JSON values,
rejecting callbacks/elements, undefined, cycles, accessors, symbols, prototype
keys, sparse arrays, and nesting beyond 32 object/array levels. Merge fixture
base props, declared control defaults and this current snapshot in that order.
Ordinary prop edits and the controls' **Reset** update the existing renderer
root and preserve hooks, focus and editor state. Existing module stories
continue their deliberate remount-on-args behavior.

Only runtimes advertising `fullReset: true` receive `sg:resetFixture`. It
targets the current identity and supplies `nextGeneration: generation + 1`.
The runtime disposes the current fixture, advances generation, clears its
per-generation sequence counters and mounts a fresh fixture with the retained
props. Ready/error then identifies the new generation. Reset replay is rejected
by identity/sequence checks. The parent retains controls, resolved theme,
token overrides and live CSS; it replays current state after accepted ready.
Changing variant seeds that variant's controls; reloading the same variant
retains its edited values.

`ExternalFixtureMount(context)` resolves only after a committed mount and
returns an `ExternalFixtureInstance` with `update(props)` and `dispose()`.
Its optional `whenStable()` is a fixture-specific capture barrier after
commit, for fonts, editor initialization or other async resources. The mount
context supplies current identity/props, an abort signal and `reportError()`.
Abort on reset/disposal; check identity after every awaited operation and
dispose any late instance rather than installing it. Serialize asynchronous
updates and resets so an older update cannot overwrite newer props.

The renderer owns its roots, hooks, portals, editors, workers and fixture
subscriptions. The runtime owns its message listeners, observers and timers;
final disposal removes them deterministically. Full fixture reset must not
erase host-owned theme, token overrides or the live-CSS style element.

Errors use `sg:runtimeError` and `{code, message, recoverable}`. Codes are
`unknown-fixture`, `import`, `render`, and `asset`; display messages as text,
never HTML or an empty successful tile. React error boundaries must report
render failures. An initial failure can bind the current document without
claiming readiness; show a reload/retry action. A successful recovery clears
only errors for its accepted identity, never another document's error.

Tokens retain their separate `zudo-sg-token-tweak-bridge` apply/clear/ready
envelopes, with exact parent/source and validated custom-property payloads.
Live CSS retains direct same-origin `contentDocument` injection into
`style[data-sg-injected-css]`. They are not new runtime message types. Keep
their snapshots at the parent, retain edits before readiness, replay on
reload/reset and tear down listeners/styles when their owning scope ends.

### Source and canonical capture metadata

Descriptors may opt into `variant.source = { key, code }`. Obtain `key` from
`externalCatalogKey(slug, exportName)`; it encodes a JSON tuple, avoiding
delimiter collisions. `code` is verbatim text, including JSX or characters
that resemble HTML; never evaluate or inject it as markup. Existing
descriptors without source remain valid. Sourced variants mount the existing
accessible CodePanel, including source tabs/copy and isolated Live CSS. Variants
without source have no Source tab; a completely source-less descriptor has no
panel or panel toggle. `sourcePath` remains informational.

`validateExternalCatalogManifest(input)` validates and normalizes an array of
`ExternalCatalogEntry` rows, each containing `slug`, `variant`,
`loader: {key, module, exportName}`, `source: {key, code}`, and `capture`.
Loader modules are project-root-relative paths; generated loader functions
stay in the external bundle. All three keys must equal the canonical tuple
key, and row identities and captured asset ownership must be unique.

A capture is either `{kind: "image", key, fixture: {module, exportName}, src,
width, height}` matching the loader, or `{kind: "placeholder" | "failed", key,
note}` with an explicit nonempty explanation. Image paths are root-absolute
emitted URLs before adding the site base, with positive integer pixel
dimensions. Existing descriptor image/placeholder/no-thumbnail behavior is
unchanged unless the host opts into this canonical manifest.

This validator checks data, not files or screenshots. An image declaration
promises a real capture of the named external runtime: capture after committed
readiness and its stability barrier, then verify the emitted file, actual
dimensions and fixture/source/loader key agreement before claiming success.
Missing or invalid promised images fail the build/capture check; explicit
failed dispositions throw with their recorded note. Compare exact generated key sets,
source contents and loader references, including extra entries, before build.
The packed React proof is maintained separately. Never substitute engine React
SSR, decorative fake screenshots, or a
host route shadow for this boundary.

### Node prebuild and capture API

Import these Node-only helpers from
`@takazudo/zudo-sg/registry/external-catalog-node` in a host build script.
Do not import them from `zfb.config` (its graph must remain node-free) or from
the browser bundle. The engine does not install a browser or import React.

- `validateExternalCatalogOutputs({manifest, descriptors, loaders, sources})`
  compares complete generated arrays: missing/extra/duplicate keys, actual
  source text and loader module/export references. Generate browser loaders and
  their metadata from the same canonical manifest. The first authored variant
  owns the story's catalog tile; use
  `thumbnailFromExternalCapture(first.capture)` for its thumbnail. Every
  variant's image promise is checked, including those not used for that tile.
- `captureExternalCatalogImages({manifest, projectRoot, assetRoot, origin,
  base, previewUrl, page})` visits the actual external document with canonical
  slug/variant query parameters. `origin` is an HTTP(S) origin without a
  trailing slash, `base` defaults to `/`, and `previewUrl` is the root-absolute
  document path before adding the base.
- `validateExternalCatalogAssets({manifest, projectRoot, assetRoot, captures})`
  checks capture receipts against files. Missing images, stale loader/source
  hashes, wrong image hash/dimensions/fixture identity, and `failed` dispositions
  throw. Intentional placeholders remain labelled. A project or asset root may
  sit below a symlinked ancestor, including macOS `/var` and `/tmp`. The
  configured root itself must be a real directory or absent: a live or dangling
  symlink there is rejected, and so is every symlink beneath that root, even
  one that points back inside it. Missing output directories are created only
  after a successful capture; preflight, validation, and a failed capture do
  not create them. Captures must be complete,
  noninterlaced 8-bit PNGs of at most 16,777,216 pixels, matching the declared
  viewport dimensions. Only IHDR/IDAT/IEND critical chunks are supported;
  palette chunks are outside this browser screenshot format. Legacy descriptor
  SVG/remote image semantics are unchanged.

`loaders` and `sources` are arrays of `ExternalCatalogLoader` and
`DescriptorSource`. Pass actual generated outputs rather than reconstructing
expected copies inside the check. Receipts record actual runtime identity and
SHA-256 hashes of the loader entry file, displayed source and PNG. The loader
hash covers the entry file, not its transitive imports: rerun captures after
fixture dependency or asset changes. Receipts establish capture consistency,
not independent attestation of arbitrary host-supplied metadata.

The caller-owned `page` adapter implements `goto(url)`,
`setViewportSize({width,height})`, `screenshot({type: "png", scale: "css"})`,
`whenStable()` and `getSnapshot()`. The latter two invoke the actual
`createExternalPreviewRuntime()` controller in the loaded document. Wait for
the host-exposed controller property to exist before calling `whenStable()`;
apply the browser runner's normal timeout. The helper checks committed
readiness, errors and identity before and after the screenshot. The host must
surface browser console errors and close its browser/server in `finally`.

Run this sequence from a Node script in the host's build command:

1. Generate descriptors/source/loader metadata from the canonical manifest and
   call `validateExternalCatalogOutputs`.
2. Build the independent external preview, serve it under the intended base,
   and capture into `public/`. Missing promised images cannot represent a
   successful catalog build.
3. Save the returned serializable receipts, validate assets in `public/`, then
   run the final `zfb build` to copy those assets into `dist/`.
4. Validate the same receipts against the emitted asset directory and verify
   built browser loads. Use `assetRoot: "dist"` at the root base; zfb 4 copies
   public assets under the base, so `/styleguide/` uses
   `assetRoot: "dist/styleguide"`. Capture `src` stays `/captures/example.png`;
   the helper resolves it beneath `assetRoot` without adding the URL base.

Adding source text alone neither runs captures nor makes thumbnails mandatory
for existing catalogs. Source-less legacy descriptors do not use this opt-in
manifest check. The focused helper tests cover framework-independent capture
orchestration; the separately installed React consumer supplies real screenshots.

## Release scheme

Stable only. `v*.*.*` tags publish to the npm `latest` dist-tag — there is no
`next` prerelease channel for this package. See the
[release runbook](https://github.com/Takazudo/zudo-sg/blob/main/packages/styleguide/RELEASE.md).

## License

MIT

## Component testing

For native previews, set `testing: true` in the second argument of
`withZudoSg`. Create `component-tests.json` in the host root for either renderer.
Each entry is public. Keep credentials, paths, test code and private fixture data
out of these four strings.

```json
[
  {
    "caseId": "input-required",
    "slug": "input",
    "variant": "Playground",
    "title": "Require a value"
  }
]
```

Use the final catalog slug and the exact Story export name. For a descriptor
use its variant's `exportName`. IDs use lowercase letters and digits with
single hyphens between words. Restart the server or rebuild after editing
the manifest. Duplicate IDs and unknown variants fail validation.

Install `@playwright/test@^1.66.0` as a dev dependency in the **test host**
and run `pnpm exec playwright install chromium`. Other hosts can omit it.
Run from the host root with a dedicated `playwright.components.config.ts`.
Set the base URL to your running static preview, including its site base.

```ts
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./component-tests",
  testMatch: "*.component.ts",
  outputDir: "component-results",
  use: { baseURL: "http://localhost:4321/" },
  reporter: [["list"], ["@takazudo/zudo-sg/testing/reporter"]],
});
```

Create `component-tests/input.component.ts` and add the script
`"test:components": "playwright test -c playwright.components.config.ts"`
to your package. The callback receives the host's Playwright page and the
selected Story. Keep these Node imports in test files.

```ts
import { expect } from "@playwright/test";
import { sgTest } from "@takazudo/zudo-sg/testing/playwright";

sgTest("input-required", async ({ story }) => {
  await story.controls.set("Required", true);
  await expect(story.frame.getByRole("textbox")).toHaveAttribute("required");
  await story.reset();
  await expect(story.frame.getByRole("textbox")).not.toHaveAttribute("required");
});
```

Use `createSgTest({ componentsSlug: "/examples/[slug]" })` from the same
entry for a custom detail route. The fixture reads the preview URL from the
detail page. Native frames and same-origin `external-v1` previews must mount
a visible interactive element. Legacy external previews are unsupported.
`story.frame` is a Playwright FrameLocator. Control edits use exact labels.
Assert the rendered effect after an edit. Reset restores the controls and
reloads a native frame or uses the external renderer's full-reset capability.

Native preview HTML and its running island identify their build automatically.
For a separately bundled `external-v1` renderer, generate a fresh UUID v4 once
per preview build, for example with Node's `randomUUID()` in your build script.
Use the same literal in three places, as in the React descriptor fixture.

1. Set `testing: { externalBuildId: previewId }` in the generated SG config.
2. Emit `<html data-sg-preview-build="…">` in the preview document with this UUID.
3. Compile the UUID into the renderer bundle. Before announcing readiness, set
   `document.documentElement.dataset.sgRuntimeBuild = previewId` from that constant.

Never copy a stamp from the URL, parent page or another artifact at runtime.
The fixture checks both stamps on the mounted document before and after the
callback and on reset. Missing or mismatched stamps invalidate the report.
The SG still gets a fresh report identity on every site build.

Run `pnpm test:components` or `pnpm test:components --grep @sg:input-required:`.
The repository example in `scripts/test-components.mjs` also checks every
registration against Playwright JSON discovery using `parseCases` and
`checkDiscovery` from `@takazudo/zudo-sg/testing`. Use that preflight in CI to
catch missing implementations even on a filtered run.

On the component detail page, expand **Tests** to copy a command or open
`component-report/results.json`. The selected file stays in memory on this
page. A filtered report leaves other cases at **Not run**. Each build has
its own identity, even if the commit is unchanged. Rebuilt sites or changed
case lists show **Stale**. Malformed and incomplete runs show **Invalid**.
Only load reports you trust. Identity checks detect mismatches but do not
authenticate the file.
