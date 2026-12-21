# ADR: Styleguide engine package (`@takazudo/zudo-sg`) — seam and contract

Status: **Accepted** (epic #648, decision sub-task #650, 2026-09-13), with
framework-migration amendments recorded below. Model: zudo-doc's package-owned
route seam (`$HOME/repos/myoss/zudo-doc/packages/zudo-doc/docs/adr/route-injection-seam.md`).
Current toolchain pins: `@takazudo/zfb` **10.0.1**, `@takazudo/zudo-doc`
**19.1.1**, `@takazudo/zdtp` **0.11.3**, pnpm 12.29.0, Node 26.15.0 (`mise.toml`). The engine's
peer ranges are `^10.0.1` / `^19.1.1` (§13 window retired 2026-10-24) /
`^0.11.3`. Since zdtp 0.9.0 the dashboard adapter mounts through the host's
zudo-react runtime and the engine has no Preact dependency (2026-10-28
amendment to decision 10).

The original sections and spike report retain the implementation history from
the earlier zfb and zudo-doc releases. The 2026-10-11 migration amendments
below define the current preview-CSS pipeline, framework scope, package peers,
wind manifest, and chrome-token contract.

## Context

zudo-sg's catalog (`src/features/styleguide/**`, `src/styleguide/data/**`,
`pages/components/*`, `pages/tokens.tsx`, six codegens, the preview CSS
"two worlds" dance) is 100 % host code. Every consumer copies it and decays
(zzmod is 70 commits behind). The epic turns it into an installable engine
package built the way `@takazudo/zudo-doc` is built. Before the move, a
throwaway spike (`__inbox/engine-seam-spike/`, gitignored, not committed)
proved the seam end-to-end against zfb 2.16 and surfaced three facts that
change the plan the epic was written with. They are recorded first because
the decisions below depend on them.

### Spike findings that override the epic text

1. **The node_modules virtual-module gap is closed in zfb 2.16.** A route
   entrypoint whose realpath is under `node_modules/.pnpm/…/routes-src/`
   imports `virtual:zudo-sg-context` / `virtual:zudo-sg-registry` and builds
   (packed-tarball host, `stage: "never"`). `paths()` is extracted from that
   `.tsx` and both injected islands register. **No `routes-src` staging is
   needed** for the virtual channel. zudo-doc's staging predates this fix.
2. **A `.zudo-sg/` stage dir cannot work in zfb 2.16.** The bundler's shadow
   mirror prunes every hidden directory and honours `.gitignore`; the ONLY
   hidden staging surface it materialises is the hardcoded allowlist
   `.zudo-doc/routes-src/**` (`crates/zfb-build/src/bundler.rs`
   `KNOWN_FIRST_PARTY_STAGING_DIRS`, zfb #1840). Staging into
   `.zudo-sg/routes-src/` fails the build with
   `Could not resolve "../.zudo-sg/routes-src/components-slug.tsx"`.
   Combined with (1), the engine does not stage at all; the only working
   staging fallback is `<projectRoot>/.zudo-doc/routes-src/zudo-sg/` (proven).
3. **zfb's island scanner does not walk `virtual:` specifiers** (it skips every
   bare specifier — `crates/zfb-islands/src/scanner.rs` `Resolver::resolve`).
   A `"use client"` component reached ONLY through the host registry behind
   `virtual:zudo-sg-registry` gets its SSR marker but no manifest entry
   (`⚠ island marker "Counter" … has no matching registry entry and will not
   hydrate`). Islands the package route imports statically register in every
   shape. Two proven ways to register a host island on package routes:
   (a) any host `pages/` file statically imports the module (the island
   manifest is site-wide — `pages/index.tsx` importing the registry registered
   `Counter`), (b) staging with a generated **relative** real-file re-export
   (`_registry-source.ts`) instead of the virtual module. (a) costs nothing and
   is the contract; (b) is the recorded fallback.
4. **`zfb dev` never scans injected package routes for islands** (found by the
   manager's browser check, amendment 2026-09-13). `crates/zfb/src/commands/dev.rs`
   `rebundle_islands` seeds the island scanner from the host's `pages/` root
   ONLY and passes an empty package-route entrypoint list ("dev's injected
   routes are served live, not materialised — #1193 … codex P1 is
   build-only"), while `zfb build` seeds every injected entrypoint
   (`build.rs` "Seed package-route islands from each route's REAL
   entrypoint"). Consequence: an island reachable only through a package route
   registers in the build but NOT in dev — the dev log says
   `no "use client" islands found; skipping islands bundle`, the preview page
   ships no `islands.js` and `ConfiguredPreviewApp` never mounts. Reproduced in
   BOTH shapes: the packed host (realpath under `node_modules`) and the
   workspace-linked host (realpath outside `node_modules` — the root zudo-sg
   dogfood case). So finding 3's rule generalises: **every island that must
   hydrate in dev is statically reachable from a host `pages/` file**, package
   islands included. Fix proven in dev with curl + Playwright (both shapes): a
   package subpath `@takazudo/zudo-sg/islands` statically imports every engine
   island (incl. `../routes-src/_preview-app.tsx`), and the host's
   `pages/index.tsx` imports it once — `/assets/islands.js` then contains
   `ConfiguredPreviewApp` and `Counter`, `html[data-sg-preview-hydrated="1"]`
   is set, the previewed button computes `rgb(37, 99, 235)`, zero console
   errors; the build is unchanged (the same island reached through two graphs
   is deduped by path, no collision warning).

   **Amendment 2026-09-16 (zfb 2.18.0, #707):** superseded. zfb 2.18.0 seeds
   `rebundle_islands` with the injected package-route entrypoints and
   resolves plugin virtual modules in the island scanner
   (zudo-front-builder PR #3025, release notes 8c65f033 / 200452e6 /
   d4a66b52) and seeds the dev CSS content globs from injected routes
   (PR #3026, f9f56aa7). Re-measured on the packed `fixtures/engine-host`
   with the seed removed: `/styleguide/assets/islands.js` 200 with manifest
   entries for `ConfiguredPreviewApp` (from the package route
   `routes-src/_preview-app.tsx`) and for a host `Counter` reached only
   through `virtual:zudo-sg-registry`; the same seedless host on zfb 2.17.0
   still 404s. The `@takazudo/zudo-sg/islands` seed and both host shims stay
   as a harmless no-op (public subpath, one release after 0.1.0), not as a
   requirement.

## Decisions

### 1. Package name and location

`@takazudo/zudo-sg`, workspace directory `packages/styleguide`, `private: true`
until #668 flips it for publishing. Public npm scope proven by
`@takazudo/zudo-doc`; the git-spec alternative (`@zudo-sg/styleguide`, like the
`@zudo-sg/ui` provider handoff) is rejected — that handoff shows the pain of
SHA-pinned git specs for every consumer. The npm name is checked by hand
before the first publish; the epic never publishes.

**Addendum (2026-09-14, #689):** the provider-handoff mode referenced above no
longer exists — it was removed (#686) and the package it named was renamed
from `@zudo-sg/ui` (`packages/ui`) to `@zudo-sg/demo-ui` (`packages/demo-ui`)
(#685). The SHA-pinned-git-spec rationale is kept verbatim as historical
context for the npm-vs-git-spec naming choice.

### 2. Dist build, shipped route sources

Vite+ Pack (tsdown) with `unbundle: true` (1:1 `src/<path>.ts(x)` → `dist/<path>.js`, keeps
`"use client"` directives), declarations by a separate
`tsc -p tsconfig.build.json` pass, `exports` map append-only (one subpath per
feature dir; types + default per entry). Route entrypoints are shipped as
**`.tsx` source** under `routes-src/` (zfb extracts `paths()` by AST from the
source file; a compiled `.js` fails with "no top-level `paths` export"):
`scripts/copy-routes-src.mjs` copies `src/routes/*.{ts,tsx}` → `routes-src/`
rewriting `../<seg>/…` → `@takazudo/zudo-sg/<seg>` and `../<file>.js` →
`@takazudo/zudo-sg/<file>`; `scripts/check-routes-src.mjs` guards presence +
no residual parent-relative imports; `virtual-modules.d.ts` is generated from
`src/routes/_virtual.d.ts`. Plugins are loaded by zfb's Node plugin host and
must be JS: `dist/plugins/*.js`. `packages/styleguide` is consumed from `dist`
even inside the workspace; `scripts/run-root-build.mjs` gains an
`ensure-styleguide-build` pre-step (zudo-doc's `ensure-workspace-build.mjs`
shape: every literal `./dist/**` exports target must exist, else build).
The pre-step also catches staleness, not just absence: a content-hash stamp
(`dist/.build-stamp`, gitignored with the rest of `dist/`) over `src/**`,
`package.json`, `tsconfig*.json` and the tsdown build pipeline's own scripts is
written by the pre-step after each successful build it runs (a direct package
build wipes it via tsdown `clean`; `files` excludes it from the tarball), and a
mismatch (or missing stamp)
triggers a rebuild the same as a missing dist target does — mtimes are
unreliable across branch switches, so the check is content, not time
(#897). Source-only exports (the `@zudo-sg/ui` shape) are rejected: plugin
entrypoints must resolve from `dist`, and the wind-manifest generator scans
the compiled package plus the route source files.

### 3. Story contract home — option (ii), duplicated structural types + drift check

- Canonical: `packages/styleguide/src/stories/types.ts`, exported as
  `@takazudo/zudo-sg/stories` (`StoryMeta`, `Story<P>`, `StoryControl<P>`,
  `StoryModule`, `defineStory`).
- `packages/ui/src/stories/types.ts` keeps a **byte-equivalent copy** of the
  type body (header comment may differ) so the provider tarball stays
  installable and type-resolvable with NO engine installed — `@zudo-sg/ui`'s
  barrel re-exports the story types, and consumers typecheck the provider from
  source (`exports` → `./src/*`), so any `import … from "@takazudo/zudo-sg/…"`
  inside the provider would be a TS2307 in every external consumer.
- Drift guard: `scripts/check-story-contract-sync.mjs` (root; compares the
  two files after stripping the leading comment block; wired into `pnpm check`).
- Verification of the choice: `scripts/verify-ui-provider-install.mjs`'s
  fixture consumer gets `src/story-contract.ts` importing
  `type { Story, StoryMeta, StoryModule }` and `defineStory` from `@zudo-sg/ui`
  and calling `defineStory(...)`; the existing `pnpm run typecheck` step then
  proves the contract resolves from the installed tarball (owner: #652).
- Rejected: (i) engine as optional peer + `import type` shim — the barrel
  re-export makes the shim a hard type dependency for external consumers;
  (iii) a third `stories` package — a publish and a peer for ~120 lines of
  types.

**Addendum (2026-09-14, #687):** the external-consumer justification above no
longer applies — the standalone provider-package mode and its CI verification
were removed (#686), so nothing typechecks `@zudo-sg/ui` from a bare tarball
without the engine installed. `packages/ui/src/stories/types.ts` now
re-exports the canonical types (and `defineStory`) from
`@takazudo/zudo-sg/stories` instead of duplicating them; `@takazudo/zudo-sg`
was added as a real `workspace:*` dependency of `packages/ui`. The file
itself is kept (not inlined at import sites) because the engine's
`new-component` scaffold (`packages/styleguide/src/cli/scaffold/`) generates
relative `../stories/types` imports and its tests assert that path.
`scripts/check-story-contract-sync.mjs` and `check:story-contract-sync` are
deleted — a re-export cannot drift. `packages/ui`'s `typecheck`/`test`
scripts now run `node ../../scripts/ensure-styleguide-build.mjs` first, since
the engine's `./stories` export resolves through `packages/styleguide/dist`.

**Addendum (2026-09-14, #689):** `packages/ui` above is the package's former
path. It was renamed to `packages/demo-ui` (`@zudo-sg/demo-ui`) in #685; the
re-export at `packages/demo-ui/src/stories/types.ts` and the
`ensure-styleguide-build.mjs` pre-step described above are otherwise
unchanged.

### 4. Preview stylesheet — standalone compile, one URL

**Current contract (amendment 2026-10-11, migration decisions D1/E4/C2).**

- Host option `previewStyles` is a required project-root-relative CSS entry.
  `withZudoSg()` passes the composed host wind data and configured component
  roots to the preview-CSS plugin. The entry is compiled independently of the
  host's global stylesheet so preview documents do not inherit host chrome.
- `compilePreviewCss()` invokes the host-installed zfb 10.0.1 CLI with an
  argument array: `zfb css --input <entry> --output <temp css> --config
  <generated config> --project-root <host root>`, followed by the component
  `--source` arguments and `--no-auto-source`. The generated config contains
  plain `wind` data only. Preserve explicit host sources and manifests; do not
  fetch a CLI or depend on a private compiler API.
- The plugin rewrites selector `:root` nodes to
  `:root[data-sg-preview-doc]`, including generated wind roots, without
  changing declaration values or duplicating the attribute. The preview
  document's `<html>` carries `data-sg-preview-doc`, giving its token roots
  greater specificity than the host's ordinary `:root` rules.
- `previewCssUrl` defaults to **`/_zudo-sg/preview.css`**. In dev the plugin
  registers the unprefixed route; zfb mounts it under the configured base and
  serves `text/css` with `cache-control: no-store`. It tracks the entry and
  imports, host config and wind manifests, component source paths and contents,
  compiler version, and source options. Build writes
  **`<outDir>/_zudo-sg/preview.css`**, without the base segment, using a temp
  file and atomic rename. The middleware does not serve stale success after a
  failed compile.

**Historical contract (before the 2026-10-11 migration).** The earlier
implementation called the private Tailwind compiler API directly, emitted a
generated safelist stylesheet, and used a host source directive. The zfb 4
implementation replaces those mechanisms with the public CLI and `wind.json`
package manifests; the standalone entry and scoped-root behavior remain.

### 5. Categories are data

`StoryMeta.category: string`. Host `categoryOrder: string[]` in
`zudo-sg.config.mjs` drives group order; categories not listed are appended
after the listed ones in alphabetical order (never dropped, never an error).
`STORY_CATEGORIES`, `StoryCategory`, `gen-story-categories.mjs` and the
`GENERATED:STORY_CATEGORIES` marker blocks are removed (#651).

### 6. Route patterns

Option `routes` with defaults
`{ componentsIndex: "/components", componentsSlug: "/components/[slug]", componentsPreview: "/components/preview", tokens: "/tokens" }`;
entrypoints `routes-src/{components-index,components-slug,components-preview,tokens}.tsx`.
Every internal href is built from `sgContext.routes` + `withBase`, never a
literal. A host `pages/` file with the same URL shape shadows the injected
route silently (zfb precedence) — that is the documented escape hatch, not a
bug.

`createRegistry(storyModules, { routes })` must receive the same route overrides
as `withZudoSg()` when a host creates its own registry facade. The injected
routes pass their resolved `sgContext.routes` automatically. The registry
reserves the story slug whose detail URL would equal `componentsPreview`
(ignoring trailing slashes), so a default `Preview` story becomes `preview-2`.
A preview path outside the detail pattern reserves no slug. The detail pattern
must contain exactly one `[slug]` placeholder; the routes plugin rejects an
ambiguous pattern before injecting routes.

### 7. What the host keeps

The host retains `pages/index.tsx` as its identity page and static-import root
for site-wide islands, plus `pages/docs/versions.tsx`,
`pages/preview/contact.tsx`, `src/features/styleguide/preview-demos/`, and
`pages/lib/_chrome-bindings.tsx` with `_body-end-islands.tsx`. The body-end
composition mounts the engine preview token panel, zudo-doc feature islands,
and sidebar-resizer initialization. The host also owns `src/config/settings.ts`,
`zfb.config.ts`, **`zudo-sg.config.mjs`**, the generated registry
**`src/styleguide/sg-registry.ts`** (committed; checked with
`zudo-sg gen-registry --check`), `src/config/ui-design-tokens-manifest.ts`,
`packages/demo-ui/styles/*.css`, and `src/styles/preview-entry.css`.

**Current island rule (amended for finding 4; relaxed 2026-09-16 and rechecked
for zfb 4.3.1).** Every `"use client"` component that must hydrate on an
engine route is reached through the injected route entrypoints; the current
zfb 10.0.1 peer floor's scanner includes package routes and plugin virtual modules in both build and
dev. The host keeps one shim, `pages/lib/_zudo-sg-islands.ts`, containing
`import "@takazudo/zudo-sg/islands";`, imported by `pages/index.tsx` (which
also reaches the preview token panel through `_body-end-islands.tsx`). It is
retained for API stability and is a no-op under the current peer floor.
`@takazudo/zudo-sg/islands` (`src/islands.ts` →
`dist/islands.js`) is a
side-effect module that statically imports every engine island:
`DetailWorkbench`, `CodePanel`, `CatalogFilter`, `PreviewTokensButton`, the
preview token panel bootstrap, and `../routes-src/_preview-app.tsx` (the
configured preview wrapper, which lives in `routes-src/` because it imports
the registry virtual module; the relative escape from `dist/` into
`routes-src/` is deliberate and resolves in the published tarball).
`fixtures/engine-host` (#665) ships the same shim. Stories' components need nothing: catalog thumbs are SSR-only and the
preview app is one client island whose bundle carries the story closures.

### 8. Framework scope

Preact/zfb hosts only. React 19 hosts (zudo-text, pgen) are an explicit
non-goal. The seam that would enable them later: a fourth host-path option
`previewRendererModule` (host module exporting
`renderPreview(node, container)` / `unmountPreview(container)`), re-exported
as `virtual:zudo-sg-preview-renderer` with the same resolve/guard rules as
decision 10; the routes-only preview wrapper would import it instead of
Preact's `render`. Not built in this epic.

**Amendment (2026-09-26, epic #879, S1–S6).** Partly superseded. A
non-Preact host is now supported through a second registry source —
**descriptor registry mode** — combined with **`externalPreview`** — rather
than through the `previewRendererModule` sketch above, which stays unbuilt
and is not planned. The split:

- The **engine still renders** the catalog index, category nav, search, and
  the detail page's chrome (`DetailWorkbench`'s toolbar, variant tabs,
  layout grid) — none of that requires running the host's component
  framework.
- The **host owns the preview document** entirely: the actual iframe page at
  `externalPreview.url` that mounts a story variant in whatever framework it
  is written in. The engine never renders a story's markup itself in this
  mode; `StoryDescriptor` (`packages/styleguide/src/registry/descriptors.ts`)
  is plain, serializable metadata — an id, slug, category, title, one or more
  `VariantDescriptor`s (`exportName` + `name` + optional `controls`), and an
  optional `ThumbnailDescriptor` — never a `render` function. `registry: {
  mode: "descriptor", module }` (`config/index.ts`'s `ZudoSgDescriptorRegistry`,
  `plugins/routes.ts`'s `registryMode: "descriptor"`) reads that array from a
  host module instead of the generated `StoryModule` registry, and the routes
  plugin refuses to start descriptor mode without an `externalPreview` set
  (`resolveRoutesPluginOptions`: `"descriptor mode has no in-engine preview;
  set externalPreview"`) — descriptors carry nothing to render at an
  in-engine preview route.
- The two sides of the iframe speak **protocol v1** (decision 16) — a small,
  framework-free postMessage contract — instead of the engine mounting
  Preact directly into the frame the way module mode's own
  `/components/preview` route does.

`previewRendererModule` would have asked a non-Preact host to hand the
engine a `renderPreview`/`unmountPreview` pair invoked *inside the engine's
own* preview route — i.e. still one shared document, with the engine
choosing when and how to call into the host's renderer. Descriptor mode +
`externalPreview` rejects that shape: the host's preview document is a
completely separate route the host builds, serves, and owns end to end, and
the engine only iframes it. This is why the epic committed to descriptor
registry mode together with `externalPreview` instead of finishing the
`previewRendererModule` seam — it needed no new render-time coupling to the
host's framework, only a data contract (`StoryDescriptor`) and a postMessage
contract (protocol v1).
`fixtures/descriptor-host` (a sibling issue, #887) is the reference
descriptor-mode + `externalPreview` host.

**Migration amendment (2026-10-11, zfb 4 migration D1/E3).** Module mode is
now scoped to zfb hosts using its zudo-react runtime; stories and engine
islands use that runtime. The descriptor-mode + `externalPreview` path above
is unchanged and remains available to hosts using another framework or none.
The `/tokens` route still mounts zdtp through an opaque, dynamically loaded
Preact adapter inside a zudo-react island. The engine owns that Preact runtime
as a regular dependency; it is not a host peer.

**Amendment (2026-10-28, #1034).** zdtp 0.9.0 is Preact-free: the `/tokens`
adapter still loads lazily inside the zudo-react island, but now calls
`mountTokenDashboard` from `@takazudo/zdtp/dashboard/client`, which mounts on
the host's zudo-react runtime. See the decision 10 amendment of the same date.

### 9. Composition API

`import { zudoSg, withZudoSg } from "@takazudo/zudo-sg/config"` (pure data,
no `node:` imports — loadable by zfb's node-free config evaluation).
`zudoSg(options)` returns `{ plugins, collections }`:

- `plugins`: `{ name: "@takazudo/zudo-sg/plugins/routes", options }`,
  `{ name: "@takazudo/zudo-sg/plugins/preview-css", options }`, and
  `{ name: "@takazudo/zudo-sg/plugins/zdtp-apply-proxy", options }` (dev-only
  by construction; from #657). Bare-specifier descriptors, never imported
  functions.
- `collections`: one per `componentsRoots[i].dir` —
  `{ name: "componentDocs" (i = 0) | "componentDocs<i>", path: dir, include: ["**/*.mdx"] }`.

Hosts write `plugins: [...preset.plugins, ...sg.plugins]`,
`collections: [...preset.collections, ...sg.collections]`;
`withZudoSg(presetFragment, options)` does exactly that merge (engine plugins
AFTER the zudo-doc preset's). The routes plugin fails at `setup()` when no
`@takazudo/zudo-doc/plugins/routes` descriptor is present in
`ctx.config.plugins` (its routes import `virtual:zudo-doc-route-context` /
`virtual:zudo-doc-chrome-bindings`; hosts need `packageOwnedRoutes: true`).
When that descriptor has an empty `settings.headerNav`, `withZudoSg` supplies
links to the resolved Components and Design Tokens routes and adds the search
control. A non-empty host nav is left untouched; `chromeDefaults: false`
disables this minimal-host default.

### 10. Cross-sub-task constants (Waves 5–6 branch on these)

| Constant | Value |
|---|---|
| Virtual modules | `virtual:zudo-sg-context` (export `sgContext`), `virtual:zudo-sg-registry` (re-exports `storyModules`, `storyExportOrder` from the host registry path) |
| `sgContext` shape (JSON only) | `{ base, routes, categoryOrder, uiPackageName, previewCssUrl, catalog: { title, intro }, componentDocs: Array<{ keyPrefix, collection }> }`; `uiPackageName` is nullable when omitted from config and is used for catalog labels (`componentDocs` added by #670) |
| Routes plugin options | `{ registryModule, routes, categoryOrder, uiPackageName?, previewCssUrl, catalog }`; `uiPackageName` is optional and is used for catalog labels (+ `tokensManifestModule`; + `componentDocs` from #670 — `zudoSg()` pairs each `componentsRoots[i]` registry key prefix with `componentDocs*` collection `i`, and the detail route resolves a story's doc from the root its key belongs to) |
| Preview-CSS plugin options | `{ previewStyles, previewCssUrl }` |
| Staging | **none** — inject `routes-src/*.tsx` from the package realpath (workspace or node_modules); no `.zudo-sg/` dir, nothing to gitignore |
| Route entrypoints | link assets only (`<link href={withBase(sgContext.previewCssUrl)}>`), read data from the virtual modules, call zudo-doc factories (`createRouteContext`, `createChrome`) — never plugin helpers |
| Preview island | `routes-src/_preview-app.tsx`: `"use client"`, default export `ConfiguredPreviewApp` (displayName equal), statically imported by `components-preview.tsx`, renders `<PreviewApp registry={registry}/>`; the registry travels as an in-bundle argument, NEVER as island props (`data-props` is JSON — render closures would be dropped) |
| Dev-hydration seed | `@takazudo/zudo-sg/islands` → `./dist/islands.js` (side-effect imports of every engine island + `../routes-src/_preview-app.tsx`); host shim `pages/lib/_zudo-sg-islands.ts` = `import "@takazudo/zudo-sg/islands";`, imported by `pages/index.tsx`. Kept for API stability; a no-op at the current zfb 4.5.3 floor, where dev and build scan injected routes |
| Registry shim | `routes-src/_registry.ts` builds `createRegistry(storyModules, { categoryOrder, storyExportOrder, routes: ctx.routes })` once; every entrypoint and the preview wrapper import it |
| Package styles and wind manifest | `@takazudo/zudo-sg/styles.css` → `./styles.css` (engine chrome styles); `@takazudo/zudo-sg/wind.json` → `./dist/wind.json` (engine utility candidates registered by `withZudoSg()`). zudo-doc 6 also supplies its own public `wind.json`; zfb composes package manifests with host `wind` configuration. There is no engine utility stylesheet export. |
| Consumer CSS order | The current starter declares `@layer zw-reset, zd-flow`, then imports zudo-doc `theme.css`, host token/component CSS, zudo-doc `content.css`, `features.css`, `page-loading.css`, zdtp dashboard CSS, and zudo-sg `styles.css`. zfb composes wind utilities from host configuration and package manifests; utilities and authored engine styles are unlayered, and dashboard styles follow content CSS to win ties with prose. zudo-doc 6's `theme.css` supplies token values without the former color reset. |
| Host-path contract | option value = project-root-relative path string (absolute accepted); `resolve(ctx.projectRoot, value)`; must be an existing FILE; normalized to a forward-slash absolute path; the virtual module re-exports that absolute path verbatim (zfb remaps it into the shadow); missing/empty/directory → throw at `setup()`: `[zudo-sg] option "<name>" = "<value>" resolved to <abs> (relative to projectRoot <root>), which is not a file`; absent-and-required → `[zudo-sg] option "<name>" is required (project-root-relative path, e.g. "<example>")`. Shared module `packages/styleguide/src/host-paths.ts` (`resolveHostModule(projectRoot, optionName, value, { required, example })`, `withBaseUrl(base, path)`) |
| `zudo-sg.config.mjs` | `{ componentsRoots: [{ dir, importBase }], registryOut: "./src/styleguide/sg-registry.ts", categoryOrder, uiPackageName?: "@zudo-sg/demo-ui", barrelIndex, tokens: { cssFiles, manifestOut }, previewStyles: "./src/styles/preview-entry.css", previewCssUrl?, routes?, catalog? }`; `uiPackageName` is optional and only names the package used in generated usage snippets and catalog labels; the routes plugin's `registryModule` is `registryOut` |
| CLI | `bin: { "zudo-sg": "./bin/zudo-sg.js" }`; commands `gen-registry [--check]`, `new-component <name> --category <c> [--nested] [--skip-barrel]`, `gen-token-manifest [--check]` |
| Fallback if a zfb release reintroduces the node_modules virtual gap | stage `routes-src/` into `<projectRoot>/.zudo-doc/routes-src/zudo-sg/` (the only allowlisted hidden dir) and, when host islands must register through the registry, overwrite the staged `_registry-source.ts` with a RELATIVE re-export (`../../../src/styleguide/sg-registry.ts`; an absolute path bundles the live tree next to the shadow → two preact copies → `Cannot read properties of undefined (reading '__H')` at SSR) |

### 11. Package boundary

`files: ["dist", "bin", "routes-src", "virtual-modules.d.ts", "styles.css", "CHANGELOG.md", "README.md"]`.
The `doc/` workspace (zudo-sg-doc.takazudomodular.com), the root styleguide
site, `apps/demo`, `packages/ui` and `fixtures/` are not part of the package;
`scripts/check-pack.sh` (#668) packs and asserts the tarball has no `doc/`,
`pages/`, `src/content`, `apps/`, `packages/ui` paths and that every `exports`
target exists.

### 12. Release scheme

Stable only. `v*.*.*` tags publish `@takazudo/zudo-sg` to npm `latest`
(`publish-zudo-sg.yml`, `NPM_TOKEN`, provenance). No `next` channel, no
prerelease handling, no dist-tag cleanup. Version source of truth is
`packages/styleguide/package.json`; the first release is one `/l-make-release`
run from `main` after the epic merges.

**Amendment (2026-11-12, #1069): tokenless publication and shared release
orchestration.** The `NPM_TOKEN` named above is retired from the release
path. Both `publish-zudo-sg.yml` and `publish-create-zudo-sg.yml` authenticate
only through npm Trusted Publishing (GitHub OIDC, `id-token: write` on the
publish job alone); no workflow injects or falls back to an npm token. pnpm
11's native publish performs the OIDC exchange, so `pnpm publish` (with its
`workspace:` rewriting and explicit `--provenance`) stays the publisher. The
canonical procedure for both packages is `packages/styleguide/RELEASE.md`;
the Claude `/l-make-release` skill and the Codex `zudo-sg-release` skill are
thin adapters over it and `scripts/release/release.mjs`. A dispatch-only
`release.yml` coordinator verifies a candidate on `main` (exact push CI,
manifest, notes, registry state), creates the tag and explicitly dispatches
the publisher; each publisher re-verifies in Actions, skips publication when
the version already exists with matching provenance, and completes the
GitHub Release in a separate `contents: write` job. Stable-only `latest`, the
tag namespaces and the release gates are unchanged.

### 13. Required peers and inherited host prerequisites

**Amendment (2026-10-19, #1017 / #1019): bounded two-major zudo-doc peer
window.** The workspace, `doc/`, the engine-host fixture (and therefore the
`create-zudo-sg` template) and the React descriptor fixture move to
`@takazudo/zudo-doc` 7.0.0. The engine's `@takazudo/zudo-doc` peer becomes
`^6.2.0 || ^7.0.0` instead of `^7.0.0`.

- **Why.** zudo-sg 0.5.5 declares `^6.2.0`, so it rejects zudo-doc 7.0.0 and
  blocks downstream doc 7 consumers (#1009). A plain `^7.0.0` would follow the
  "peer floors follow latest" policy below, but zudo-doc 7 requires Node
  `>=24 <25` and KaTeX `^0.18.2 || ^0.19.0`. That would drop adopters that
  still run Node 22 on zudo-doc 6. The window keeps both groups supported.
- **Exact scope.** This is the only exception to "peer range is exactly
  `^<root pin>`". It applies only to owner `packages/styleguide` and package
  `@takazudo/zudo-doc`. The range must be spelled exactly
  `^6.2.0 || ^<root pin>`. The retained floor is fixed at `6.2.0` as
  `DOC_PEER_WINDOW` in `scripts/check-first-party-peer-floors.mjs`. The newest
  alternative must equal `^<root pin>`, so it still follows latest. Plain
  `^<root pin>` stays valid. Every other `||` form is rejected: other packages,
  demo-ui, another retained floor, a stale newest floor, reversed order, three
  or more alternatives, and whitespace variants. Owner direct copies must still
  equal the root pin. Unit tests cover each rejected case.
- **Tested lanes.** Doc 7 is exercised by the workspace and by the engine-host
  and React descriptor fixtures, which declare Node `>=24 <25`. The older half
  is exercised by `fixtures/descriptor-host`, which stays on zudo-doc 6.2.0 +
  KaTeX 0.16.x and is verified on Node 22 (PR Checks re-runs its packed-consumer proof on Node 22).
  `scripts/descriptor-host-compat-lane.mjs` asserts that lane in a unit test
  and in `verify:descriptor-host-install`, so a generic dependency-bump run
  cannot silently move it to doc 7. Limitation: descriptor-host disables the
  in-engine preview and `/tokens` routes. The lane proves descriptor-mode
  compatibility on doc 6, not every engine mode.
- **Node.** The engine itself declares no Node floor. Doc 7 hosts need Node 24.
  The `create-zudo-sg` CLI keeps `>=22`, but the project it generates needs
  Node 24.
- **Exit condition.** When doc 6 / Node 22 support is retired, drop the 6.x
  alternative so the peer is plain `^<root pin>`. Then remove
  `DOC_PEER_WINDOW` and its tests, and move or retire the descriptor-host lane.
  Any other window needs its own ADR amendment.

**Amendment (2026-10-24): the zudo-doc 6 / Node 22 window is retired.**
zudo-doc 8.0.0 requires zfb `^5.0.1`, and zfb 5 requires Node `>=24`.
zudo-doc 6.2.0 only accepts zfb `^4.5.0`. So keeping the window would have
needed a second two-major window on the zfb peer, and the doc peer would have
skipped doc 7 (`^6.2.0 || ^8.0.0`). The exit condition above is applied. The
engine's zudo-doc peer is plain `^8.0.0`. `DOC_PEER_WINDOW`, its tests and
`scripts/descriptor-host-compat-lane.mjs` are removed, as is the PR Checks
Node 22 re-run. `fixtures/descriptor-host` stays as the descriptor-mode
packed-consumer proof, now on zudo-doc 8.0.0, zfb 5.0.1 and KaTeX 0.19. The
engine and generated hosts need Node 24. Only the `create-zudo-sg` CLI
process itself still declares `>=22`.

**Migration amendment (2026-10-11, zfb 4 migration S3a/E3).** Current
required engine peers are `@takazudo/zfb ^7.2.0`, `@takazudo/zudo-doc
^14.0.0`, and `@takazudo/zdtp ^0.9.10`. The engine has no Preact peer. It
declares `preact ^10.29.1` as a regular dependency solely for the opaque
dashboard adapter that mounts zdtp inside the always-injected `/tokens`
route; zdtp's compatible range resolves to the same runtime. Hosts render
components and stories with zudo-react and do not install a renderer directly.
The host also retains zfb's matching runtime and Markdown WASM packages, plus
`diff`, `katex`, and `zod` required by the published zudo-doc/zfb route graph;
the package README records the fixture-equivalent install command.

**Amendment (2026-10-28, #1034): zdtp 0.9.0 drops Preact.** The zdtp peer
floor is `^0.9.0`, and the engine no longer declares `preact` in any
dependency field. `TokenDashboard` is now a zudo-react component, and the
engine adapter calls `mountTokenDashboard(host, props)` from
`@takazudo/zdtp/dashboard/client`, disposing the returned handle on island
teardown. zdtp bare-imports `@takazudo/zfb/zudo-react*` through its optional
`@takazudo/zfb ^5.1.2` peer, so it shares the host's zfb runtime.
`verify:styleguide-install` now proves that contract on the packed host: no
`preact` in the resolved graph or lockfile, and zdtp, the engine, and the host
resolve one `@takazudo/zfb` package (realpath); a bundle probe of the adapter
and zdtp client confirms zero Preact inputs and one zudo-react source. The
Preact sentences in the paragraph above are historical.

**Policy amendment (2026-10-13): peer floors follow latest.** This replaces
the "a floor is raised only when an upstream peer forces it" rule below, and
the correctness-only exceptions that extended it. Every first-party
`@takazudo/*` peer floor, in the engine and in `@zudo-sg/demo-ui`, now tracks
the newest published release of that package at each dependency-bump round.
The `/dev-bump-zudo-deps` resolver's peer-floor rows are applied, not
skipped. The workspace already installs exactly those versions, so the floor
is the tested version and not an older, untested minimum. The cost is that
adopters must upgrade the toolchain together with the engine. Under this
policy the floors are zfb `^10.0.1`, zudo-doc `^19.1.1` (the §13 window was
retired on 2026-10-24), and
zdtp `^0.11.3`. `create-zudo-sg` requires Node.js 26.15.0. The amendments below are historical.

**Enforcement (2026-10-13, #1004).** `pnpm check:peer-floors`
(`scripts/check-first-party-peer-floors.mjs`) runs first in `pnpm check`, so
PR CI and b4push fail on drift. For every `@takazudo/*` name in the engine's
and demo-ui's `peerDependencies` / `peerDependenciesMeta` it requires one
unambiguous exact stable root pin, a peer range of exactly `^<root pin>`, and
any direct copy in the owner equal to the root pin. Other range forms are
rejected rather than interpreted. It checks manifest agreement only, not
`node_modules`, the lockfile, or registry freshness.

**Amendment (2026-09-15, #696 / #671):** reverse the original optional-peer
treatment of `@takazudo/zdtp`. It is now a required peer at `^0.8.0`: the
always-injected `/tokens` route value-imports `@takazudo/zdtp/dashboard`
through `token-dashboard/create-token-dashboards.tsx`, so a host cannot build
the engine without it. Gating that route behind another configuration option
is outside this release's scope. The apply proxy and lazy panel helpers keep
their import-failure guards as defensive handling; those guards do not make
the package optional.

The other engine peers are `@takazudo/zfb ^2.20.0`,
`@takazudo/zudo-doc ^5.26.2`, and `preact ^10.29.8`. These are floors, not
pins: the workspace and the foreign-install fixture install `@takazudo/zfb`
2.20.0 against the `^2.20.0` floor. A floor is raised only when an upstream
peer forces it.

**Amendment (2026-09-20, #731):** zudo-doc 5.26.0 requires the zfb 2.19.0
family, so the engine floors now follow at `^2.19.0` / `^5.26.0`. The host
uses `bundleZdtp: true` with `designTokenPanel: false` to keep its preview
token panel working without filtering an internal preset plugin. (It carried
two custom panels until the doc-chrome one was removed; `bundleZdtp` is now
load-bearing on its own, since bundling otherwise follows `designTokenPanel`
and would stub the loader the preview panel needs.)

**Amendment (2026-09-24, #848):** zudo-doc 5.27.0 raises its zfb-family peer
floors to `^2.20.2`, so the engine follows those floors. The workspace also
adopts zdtp 0.8.2; its 0.8.1 mode-pair editing and override round-trip changes
are additive, with no host migration required. The root, docs host, and foreign
fixture ignore `.zudo-doc/` because zudo-doc now stages installed route sources
there during builds.

**Amendment (2026-09-27, #893):** the zdtp floor advances to `^0.8.5`.
0.8.4 recovers an owned panel root left empty by an SPA remount
(Takazudo/zudo-design-token-panel#986). 0.8.5 stops a fresh mount from
persisting a closed state over the stored open intent for one flush
(Takazudo/zudo-design-token-panel#1000). Without both, a host loses the
preview token panel across SPA navigation or a reload, so this is a
correctness floor like #863's. The zfb family pins move to 2.21.1, but the zfb floor stays at `^2.20.3`
because nothing in 2.21.x is required.

**Amendment (2026-09-25, #863):** the zfb floor advances to `^2.20.3`
to require the staged-workspace SSR fix that preserves one physical Preact
runtime for hooks and provider context. This correctness requirement extends
the upstream-peer-only floor policy above. zudo-doc remains at `^5.27.0`.

**Amendment (2026-09-16, #710):** raised the `@takazudo/zfb` floor from
`^2.17.0` to `^2.18.0` and the `@takazudo/zudo-doc` floor from `^5.24.0` to
`^5.25.0`. This is forced, not elective: zudo-doc 5.25.0 raised its own
`@takazudo/zfb` peer floor to `^2.18.0`, so the engine's floor must follow to
keep resolving against it.

`diff` and `katex` belong to zudo-doc's dependency graph: its published
`dist/doc-history/index.js` and `dist/math-block/index.js` import them. With
`packageOwnedRoutes`, the bundler resolves those specifiers even when the
corresponding features are disabled. They remain inherited host prerequisites,
not engine peers. `packages/styleguide/README.md` classifies the complete
fixture dependency set and links the upstream packaging report.

### 14. Engine chrome color namespace

**Accepted (2026-09-21, #797 / #798); rechecked 2026-10-11 under the zfb 4
migration (D1/E4/H1).** The engine owns eleven raw color properties:
`--sg-bg`, `--sg-fg`, `--sg-surface`, `--sg-surface-2`, `--sg-border`,
`--sg-border-strong`, `--sg-muted`, `--sg-accent`, `--sg-on-accent`,
`--sg-focus`, and `--sg-success`. `packages/styleguide/styles.css` declares
their defaults in one `:where(:root)` block. `packages/styleguide/src/config/wind.ts`
maps matching `sg-*` color tokens to those properties, and the package's
`wind.json` manifest makes engine utility candidates available to zfb.

The raw namespace remains independent of zudo-doc's `--zd-*` roles and the
host component library's `--color-*` roles. Its defaults have zero specificity,
so an ordinary, unlayered host `:root { --sg-border: … }` rule can override an
engine value regardless of stylesheet order. Keep host overrides unlayered;
layered rules lose to the engine's unlayered defaults. The host owns
`color-scheme`, and all color values use `light-dark()` or values derived from
zudo-doc's raw scheme-aware properties. A complete retheme should override each
relevant role because derived defaults read the `--zd-*` properties directly.

Use the semantic classes registered in the engine wind map: `bg-sg-*` for
backgrounds, `text-sg-*` for text, and the matching `border-sg-*` and
`outline-sg-*` utilities for those properties. The code panel editor has its
own sixteen `--sg-code-*` properties; host overrides should preserve at least
4.5:1 contrast for text and syntax colors against the editor background.

**Host content stays host-owned.** Scaffolded component source, token
manifests, `/tokens` dashboards, the preview canvas background, root pages,
and `apps/demo` use the host's token vocabulary. The preview document scopes
the component palette under `:root[data-sg-preview-doc]`, separate from engine
chrome. Dashboard light/dark inventory backgrounds retain their
`--zdtp-dashboard-*` values.

Hosts that previously themed engine chrome with bare `--color-border` or
other component roles must move those overrides to `--sg-*`. The breaking
theming-hook change is recorded in the engine's migration notes.

**Historical rationale from the earlier toolchain.** The original decision
was made while zudo-doc's older `theme.css` applied a color reset and the
engine used the older `@theme`/utility compiler pipeline. Those compiler and
reset details were replaced by zudo-doc 6's plain CSS token values and zfb's
wind configuration. The raw engine namespace and zero-specificity override
contract remain in force.

**Historical non-color audit (zudo-doc 5.26.2, fixture host).** The old
fixture audit recorded that the host supplied `rounded-sm`, `rounded-md`,
small text sizes, and `--shadow-card`, while zudo-doc supplied `rounded-full`,
`text-heading`, and `--shadow-lg`. It predates the zfb 4 wind migration; the
current token map and package manifests are authoritative for the present
contract.

### 15. Header token trigger

**Accepted (2026-09-21, epic #813).** The header icon for the preview token
panel, removed alongside the doc-chrome panel in #811, comes back as an
engine feature rather than host code: `withZudoSg()` takes a
`headerTokenTrigger?: boolean` option (default `true`) and appends an
`{ type: "html" }` item to the zudo-doc routes plugin's
`settings.headerRightItems`.

**Why this runs as its own pass, after `chromeDefaults`.**
`withStyleguideChromeDefaults` (decision 9) early-returns on a non-empty host
`headerNav`, and the whole map is skipped when `chromeDefaults === false` —
both are deliberate, so an adopter's own navigation is never overwritten.
Routing the trigger through that same function would inherit both
early-returns, which would skip it on exactly this project (a 4-entry
`headerNav`) and on any host that opts out of chrome defaults. The trigger
runs unconditionally in a second, later pass instead — later so it trails the
`search` item the chrome-defaults pass may itself have appended.

**Three vehicles were on the table; two are rejected:**

- **`chromeBindings.headerRightComponents`** — the supported channel for a
  custom header-right `component:`, wired through a host's own
  `settings.chromeBindingsModule`. Rejected: it is host-owned. The engine
  cannot register a renderer into it without either clobbering whatever the
  host already registered there, or requiring every adopter to hand-wire the
  file before the trigger would ever appear — the opposite of "restores the
  icon for free."
- **The built-in `{ type: "trigger", trigger: "design-token-panel" }`** —
  zudo-doc ships this trigger type out of the box. Rejected: it is gated on
  `flags.designTokenPanel`, the exact flag #811 turned off, so using it would
  mean re-enabling that flag; and it fires the doc-chrome
  `toggle-design-token-panel` channel, which is wired to the (removed)
  doc-chrome panel, not the preview panel this trigger needs to open.
- **`{ type: "html" }`** — accepted. It needs no host registry entry, carries
  its own inline visibility script (see decision 10 / the route-marker
  entry), and dispatches the preview panel's own `toggle-preview-token-panel`
  event directly from its `onclick`.

For accuracy: an *unknown* header-right `component:` name — the shape used by
the rejected first vehicle if it were half-wired — does not silently render
nothing. `Header.renderRightItem` throws
(`[zudo-doc] Unknown header-right component "<name>" at
Header.headerRightItems[<index>].component. Register a callable renderer as
chromeBindings.headerRightComponents[...] …`) whenever a `component:` item
has no matching dispatch entry. The chosen `{ type: "html" }` vehicle has no
such registry lookup and cannot hit this failure mode.

**Identifiers**, deliberately distinct from the retired doc-chrome ones so
#811's regression guard (which asserts the retired ids are gone) keeps its
meaning: button `id="sg-preview-tokens-trigger"` (retired:
`sg-doc-tweak-trigger`) dispatching `toggle-preview-token-panel` (retired:
`toggle-sg-doc-tweak`). `design-token-trigger` is zudo-doc's own built-in
trigger id and is never reused here.

**Visibility** is an engine-route marker, not an iframe subscription (an
iframe count is the wrong signal — `/tokens` has none, `/components` renders
previews inline). The button ships `hidden` in the same HTML blob as its
inline sync script; `chromeProps()` (`src/routes/_chrome.tsx`) emits a
`<div hidden data-sg-engine-route>` marker into its `bodyEnd` slot — not the
header, which carries `data-zfb-transition-persist` and the client router
lifts whole across a navigation, so a marker there would go stale. The script
re-syncs `btn.hidden` from `document.querySelector("[data-sg-engine-route]")`
immediately, again on `DOMContentLoaded` (a hard load can run the immediate
sync before the header is parsed), and on every
`AFTER_NAVIGATE_EVENT`.

**A host-owned header must list the item itself.** `withZudoSg()`'s append
lands on the zudo-doc routes-plugin descriptor's own copy of `settings`, so a
host page that renders its own header — here `pages/index.tsx` →
`_header-with-defaults.tsx`, which reads the original
`./src/config/settings.ts` module — never sees it. That is not cosmetic:
zfb's client router PERSISTS the `<header>` node across a swap (it lifts the
live header into the incoming body and discards the incoming one), so the
header the session first loaded serves every later navigation. A session
entering at `/` therefore carried a trigger-less header into `/components`
and `/tokens` for its whole lifetime, and the button was absent rather than
hidden. The engine exports `HEADER_TOKEN_TRIGGER_ITEM` for this; this
showcase lists it in `settings.headerRightItems`, and `withHeaderTokenTrigger`
detects the already-installed button id and skips its own append, so exactly
one button is emitted per page. Adopters whose `/` renders a zudo-doc header
must do the same.

### 16. Preview postMessage protocol v1

**Addendum (#957, external-runtime contract):** protocol v1 and its import-free
`preview/messages` leaf remain compatible. The opt-in
`preview/external-runtime` leaf defines `runtimeVersion: 1`, strict
slug/variant/session/document/generation identity, ordered messages, full reset
and runtime errors. Strict mode must be selected before first readiness and
never falls back to identity-less messages. `sg:ready` means committed mount;
an initialization failure reports an identity-bound error, not successful
readiness. The public package README's “External runtime contracts” section
specifies the handshake, ownership, separate token/direct-DOM CSS channels,
cleanup and reset semantics. #958 implements `preview/runtime`'s
`createExternalPreviewRuntime`, configured with `externalPreview.runtime:
"external-v1"` (or the standalone workbench/frame `runtime` prop). Controls
retain their current snapshot at the frame boundary. Reload establishes a new
host challenge, full reset advances fixture generation, and async lifecycle
work is serialized/cancelled before resource disposal. The controller exposes
`getSnapshot` and `whenStable` for host-owned capture adapters; the stability
barrier never substitutes listener initialization for a committed fixture.

`registry/external-catalog` defines a canonical tuple key shared by descriptor
source, external loader metadata and capture disposition. Optional
`VariantDescriptor.source` is plain text keyed to its exact slug/variant;
existing source-less descriptors and thumbnails stay valid. Canonical image
metadata is a promise, not capture evidence. The existing CodePanel consumes
descriptor source without a render function. Node-only public
`registry/external-catalog-node` helpers compare generated-output sets and
capture through a caller-owned browser after runtime `whenStable()`. They check
receipt identities/hashes, actual PNG dimensions and contained asset paths;
failed captures throw with their note, while intentional placeholders remain
explicit. Hosts invoke this prebuild contract from Node scripts, keeping zfb
config and browser imports node-free. Framework-independent helper tests do not
claim React capture proof; #960
owns the independent packed React consumer proof. Neither contract imports
React or changes module-story remount-on-args semantics. The intentional
opaque Preact/zdtp adapter remains independent.

**Accepted (2026-09-26, epic #879).** The parent catalog page and a variant
preview iframe (in-engine or, since decision 8's amendment, an
`externalPreview` host document) speak a small, versioned, framework-free
postMessage contract: `packages/styleguide/src/preview/messages.ts`,
published on its own as the leaf subpath `@takazudo/zudo-sg/preview/messages`
so a foreign-framework frame can implement it without importing the engine's
renderer. The module imports nothing and must stay that way.

- **`v` field.** Every message the engine sends carries `v: 1`
  (`PROTOCOL_VERSION`). `isSupportedProtocolVersion()` accepts a message
  whose `v` is `1` **or absent** (legacy v1 — a frame written before this
  field existed still works) and rejects any other value, including a future
  `2`, so a version bump is a breaking change a frame must opt into rather
  than one the parent silently reinterprets.
- **Message set.** Parent → iframe: `sg:requestReady` (recovers a one-shot
  readiness race), `sg:updateProps` (live control values), `sg:setTheme`
  (the resolved `"light" | "dark"` theme — the frame never receives the
  unresolved `"auto"`). Iframe → parent: `sg:ready`, `sg:height`. Each has a
  type guard (`isReadyMessage`, `isHeightMessage`, …) that checks both the
  protocol version and the message's own required fields.
- **Origin + source + identity.** Both directions post to their own
  `window.location.origin` — **never `"*"`** — and the receiving side
  accepts a message only when its `event.origin` matches that origin AND its
  `event.source` is the exact expected window (the specific iframe's
  `contentWindow` on the parent side). `sg:ready` / `sg:height` may
  additionally carry the frame's own `{ slug, variant }` identity;
  `matchesPreviewIdentity()` drops a report whose identity names a different
  slug/variant than the stage currently expects (a stale document that has
  not yet been torn down), while a legacy frame that omits identity still
  matches on origin + source alone. This three-layer check (origin, source,
  optional identity) is what lets `VariantFrame` reuse one iframe across a
  variant change instead of remounting it on every switch.
- **Same-origin is a hard requirement, not a convenience.** `externalPreview`
  (decision 8's amendment) makes this operationally significant: the host's
  preview document is a *separate route*, but it must still resolve to the
  **same origin** as the catalog page for the protocol's origin check to
  pass at all. A host that serves its preview document from a different dev
  port than the catalog is serving two origins and the protocol silently
  stops working (no messages ever match) — the engine ships no dev proxy to
  paper over this; see the external-preview guide (`doc/` reference) for the
  one-origin-in-dev requirement this implies.
- **`DEFAULT_FRAME_SANDBOX`** (`preview/variant-frame.tsx`) is
  `["allow-same-origin", "allow-scripts", "allow-forms"]`. Dropping
  `allow-same-origin` gives the frame an opaque `"null"` origin, which the
  protocol's origin check then always rejects — a host that needs a
  sandboxed frame with no postMessage channel back to the parent can do
  that deliberately, but not by accident.

### 17. Route opt-out and its implied opt-outs

**Accepted (2026-09-26, epic #879).** A host may set `routes.<key>: false`
for the two routes the catalog does not strictly need to function as a
component reference — `componentsPreview` and `tokens`
(`DISABLEABLE_ROUTE_KEYS`, `sg-routes.ts`). `componentsIndex` and
`componentsSlug` can never be disabled this way — they are the engine's
point — and the routes plugin fails fast
(`resolveRoutesPluginOptions`/`normalizeRoutes`) if a host tries:
`option "routes.<key>" cannot be disabled — it is the engine's point`.

Beyond that explicit opt-out, two **implied** opt-outs exist, and the same
verdict function backs both the routes plugin's route injection and
`config/index.ts`'s chrome-defaults nav so the two engine layers cannot
disagree about which routes exist:

- **`componentsPreview` is implied disabled whenever `externalPreview` is
  set.** The host's preview document replaces the in-engine route entirely,
  so injecting both would serve two documents at conflicting URLs; setting
  `routes.componentsPreview` together with `externalPreview` is a
  configuration error (`resolveRoutesPluginOptions` fails fast).
- **`tokens` is implied disabled in descriptor mode with no token
  manifest.** `isTokensRouteEnabled()` (`sg-routes.ts`) narrows the route's
  default visibility: an explicit `routes.tokens` (a string, or `false`)
  always wins; absent that, descriptor mode with no `tokensManifestModule`
  configured turns the route off by default, because a descriptor-only host
  has nothing to populate the dashboards from. **This narrowing is scoped to
  descriptor mode only** — a module-mode host keeps the pre-#879 default
  (route enabled) even with no token manifest, rendering the `/tokens` page
  with an empty-state note, exactly as before. `isPreviewTokenPanelWired()`
  is the sibling verdict for the *preview token panel* trigger (issue #872,
  unrelated to registry mode): it depends on whether
  `zdtpApplyProxy.tabsModule` is configured, not on registry mode, and now
  backs `withZudoSg()`'s `headerTokenTrigger` **default** (still overridable
  either way) — a host that never wires the apply proxy's tabs module no
  longer ships a dead header button by default, where every earlier release
  defaulted the trigger to `true` unconditionally (see decision 15, and
  `sgContext.previewTokenPanel` gating `DetailWorkbench`'s
  `toolbar.tokenPanel`).

`disabledRoutes` (`SgContext`) records every route key with no injected
route — explicit `false` and both implied cases alike — kept separate from
`SgRoutes` (which stays all-strings) so nothing downstream has to widen its
route-pattern type to accept `false`.

### 18. Compact collections

**Accepted (2026-12-18, issue #1162), amended by #1177.** The host curates
reusable assets below component granularity. Each entry documents a real
placement. The root demo replaced its ten-family gallery with the glyphs
used by SiteHeader, SiteNav and SectionNav at `/collections/icons/`. Discovery
stays upstream. The former demo slug and family paths return the normal 404.
A host opts in with `collections: { module }`; the module's
`collections` (or default) export is validated by `validateCollections` and
served through `virtual:zudo-sg-collections`, resolved under the host root
like every other host module.

- **One route per collection variant, never per item.** `routes.collection`
  (default `/collections/[collection]`) injects two entrypoints: the pattern
  for the default variant and `<pattern>/[variant]` for the rest. The key is
  disableable and **implied disabled when no module is configured**, so an
  existing host's injected route list is unchanged; `disabledRoutes` records
  it and the chrome nav omits the category.
- **The engine does not know what an item is.** Items carry id, label,
  `altLabels` (`lang`/`text`), keywords, group and description. Artwork comes
  from the host's `render(item, { variant })`. No icon package is a
  dependency of the engine.
- **SSR first.** Cells are anchors to their own `#item-<id>`, so selection,
  deep links and variant switching work without JavaScript. The search
  haystack is built by the island from the cell data attributes rather than
  serialized per cell, keeping a 240-item page close to the existing
  `/components` page weight.
- **Usage in the listing.** Descriptions and optional `reference` links
  are visible in the initial HTML. Site paths receive the configured base,
  and absolute HTTPS links can point to external references. Notes remain
  searchable. The root sets `explorer: false` for native fragment navigation
  without a toolbar or panel.
- **At most one collection island.** By default `CollectionExplorer` adds filtering, size control
  (`data-sg-coll-size` on `<html>`, restored by an inline head script before
  paint), keyboard navigation and the details panel. The default size is a
  lower-specificity rule, not an inline style, so the persisted size can win.

## Spike report — proof items (a)–(g)

Spike layout: `__inbox/engine-seam-spike/engine/` (minimal
`@takazudo/zudo-sg-spike`: `plugins/routes.js`, `plugins/preview-css.js`,
`host-paths.js`, `config.js`, `routes-src/*.tsx`, `src/registry.ts`,
`src/preview/preview-app.tsx`), a workspace-shaped host
(`__inbox/engine-seam-spike/host`, `link:../engine` → realpath outside
`node_modules`) and a packed host outside the workspace
(`/tmp/claude-1000/zudo-sg-engine-spike-host`, `pnpm pack` tarball installed
via `file:`, realpath under `node_modules/.pnpm/`, `base: "/spike/"`). Two host
stories: `Button` (plain) and `Counter` (`"use client"`, flagged so the catalog
route wraps its SSR thumb in `<Island>`).

| Item | Result | Evidence |
|---|---|---|
| (a) plugin registers `virtual:zudo-sg-context` (JSON) + `virtual:zudo-sg-registry` (host-path re-export) and injects `/components`, `/components/[slug]`, `/components/preview`, `/tokens` | **pass** | `info package route \`/components\` → pages/components.tsx` ×4; `dist/components/index.html` carries the serialized context (`registryModule: …/host/src/styleguide/sg-registry.ts`) |
| (b) dynamic `paths()` consumes the host registry synchronously | **pass** in all three shapes (workspace, staged, node_modules realpath) | `✓ 6 pages built` = `/`, `/components`, `/components/button`, `/components/counter`, `/components/preview`, `/tokens`; `dist/__zfb/routes.json` lists both slug params |
| (c) generated registry imports real host story modules and they render | **pass** | SSR HTML: `<button data-ui-button="accent" class="bg-accent text-bg px-hsp-md py-vsp-sm">Primary action</button>` on `/components`; detail page emits one `<iframe src="/components/preview?slug=button&variant=Primary">` per variant; the islands bundle contains the story closures (`"Primary action"`, `data-ui-counter`) |
| (d) two `"use client"` islands hydrate | **build: island 1 pass, island 2 pass under the locked rule. dev: BOTH fail without the host seed (finding 4); both pass with `pages/index.tsx` → `@takazudo/zudo-sg/islands` — browser-verified. Re-measured 2026-09-16 on zfb 2.18.0: dev passes for BOTH islands WITHOUT the host seed (finding 4 amendment).** | Build — island 1 `ConfiguredPreviewApp` (statically imported by the package preview route): SSR marker `data-zfb-island-skip-ssr="ConfiguredPreviewApp"` + manifest entry `…("default","ConfiguredPreviewApp","<pkg>/routes-src/_preview-app.tsx")` in `dist/assets/islands-*.js` in every shape. Island 2 `Counter` (reached only through the registry): marker `data-zfb-island="Counter" data-props='{"start":3}'` always; manifest entry ONLY when (i) a host `pages/` file statically imports the registry (`…("Counter","Counter","<host>/src/components/counter.tsx")`) or (ii) staged + relative file re-export; through the virtual channel alone zfb warns `island marker "Counter" … has no matching registry entry and will not hydrate` (scanner skips `virtual:`). Dev — without a host seed: `no "use client" islands found; skipping islands bundle`, `/assets/islands.js` 404, no `<script>` on the preview page (packed AND workspace hosts). With the seed (`import "@takazudo/zudo-sg-spike/islands"` + the registry import in `pages/index.tsx`): `/assets/islands.js` 200 (37–38 KB) containing `"ConfiguredPreviewApp"` and `"Counter"`, `<script type="module" src="/spike/assets/islands.js">` on the preview page; Playwright on `/spike/components/preview?slug=button&variant=Primary`: `hydrated: "1"`, `[data-sg-preview-app="button"]` rendered, button `background-color: rgb(37, 99, 235)`, `errs: []`; Counter clicks increment (manager's check). |
| (e) `zfb build` and `zfb dev` work | **pass** (both hosts) | build: `✓ 6 pages built`; dev (port 4391, curl): `/components`, `/components/button`, `/components/counter`, `/components/preview`, `/tokens` → 200; markers and iframes identical to build; livereload script present |
| (f) `pnpm pack` → install into a host OUTSIDE the workspace (realpath under `node_modules`) → builds | **pass, and no staging needed** | tarball = `config.js host-paths.js plugins/ routes-src/ src/ virtual-modules.d.ts`; installed at `node_modules/.pnpm/@takazudo+zudo-sg-spike@file+…/node_modules/@takazudo/zudo-sg-spike`; `stage: "never"` build injects from that realpath, resolves both virtual modules, extracts `paths()`, registers `ConfiguredPreviewApp` from the node_modules path, emits `dist/_zudo-sg/preview.css`; with `base: "/spike/"` HTML links `/spike/assets/*`, `/spike/_zudo-sg/preview.css`, `/spike/components/preview?…` while files sit at `dist/components/…`, `dist/assets/…` |
| (g) host `previewStyles` compiled with `@tailwindcss/node` served at a base-aware URL in dev and emitted in build | **pass** | dev `GET /spike/_zudo-sg/preview.css` → 200 `text/css; charset=utf-8`, `cache-control: no-store`; `/_zudo-sg/preview.css` → 404 (base honoured); editing the imported `ui-tokens.css` changed `--color-accent: #2563eb` → `#0a5` on the next request (recompile log: `preview css compiled (… 59 candidates, 4 deps)`); output contains the UI tokens (`--color-accent`, `--spacing-hsp-md: 1rem`), story utilities (`.bg-accent`, `.px-hsp-md`, `.py-vsp-sm`, `.text-bg`), zero host `--zd-*`/`#ff0000` values, and every token block rescoped to `:root[data-sg-preview-doc]`; build writes `dist/_zudo-sg/preview.css` (4576 bytes) |

Additional measurements: (1) staging into `.zudo-sg/routes-src/` fails
(`Could not resolve "../.zudo-sg/routes-src/components-slug.tsx"`); staging
into `.zudo-doc/routes-src/zudo-sg/` builds. (2) A staged real-file re-export
with an ABSOLUTE host path crashes SSR with the two-preact `__H` error; the
relative spelling works. (3) The host global bundle scanned the same component
sources, so `.bg-accent`/`.px-hsp-md` exist in BOTH stylesheets with different
token values — only the `:root[data-sg-preview-doc]` rescoping keeps the
preview faithful. (4) The engine's own `node_modules` must not carry a second
`preact` (workspace hosts dedupe via the store; the spike symlinked them).

### Browser checks (done)

- Packed host, `zfb dev`, `/spike/components/preview?slug=button&variant=Primary`:
  WITHOUT the host seed the island never mounts (finding 4); WITH
  `pages/index.tsx` → `@takazudo/zudo-sg-spike/islands` it mounts
  (`html[data-sg-preview-hydrated="1"]`, `[data-sg-preview-app="button"]`,
  computed background `rgb(37, 99, 235)` = the UI palette, not the host
  bundle's `#ff0000`, no console errors).
- Packed host, `/spike/components` with the `pages/index.tsx` registry import:
  clicking the `Counter` thumb increments (island 2 hydrates through rule 7).
- Not browser-checked: the built (`zfb build` + static serve) preview page —
  the build manifest is structurally identical to the dev bundle after the
  seed, and the build registered `ConfiguredPreviewApp` even without it.

## Consequences for the sub-issues

- #652: no `host-paths` staging concerns; engine `stories` types + provider
  copy + `check-story-contract-sync.mjs` + the verify-ui-provider-install
  story-contract file.
- #654: the preview island needs the no-props `"use client"` wrapper from the
  start (host `pages/lib/_configured-preview-app.tsx` until #662 moves it into
  `routes-src/_preview-app.tsx`); while the host pages still exist they are the
  dev seed, so nothing else is needed in Wave 3.
- #662: ship `src/islands.ts` → `@takazudo/zudo-sg/islands`; the no-stub
  build test must ALSO run `zfb dev` (or assert the dev islands bundle) with
  the `pages/lib/_zudo-sg-islands.ts` shim in the temp copy.
- #664: add `pages/lib/_zudo-sg-islands.ts` + its import in `pages/index.tsx`
  when the host catalog pages are deleted — without it `pnpm dev` loses every
  catalog island while `pnpm build` stays green.
- #665: the fixture host ships the shim; the verify script also boots
  `zfb dev` once and asserts `/styleguide/assets/islands.js` contains
  `ConfiguredPreviewApp`.
- #659: no staging, no `.zudo-sg/`; add the zudo-doc-routes-descriptor guard;
  `stage`/`registryChannel` options do not exist.
- #660/#663: `:root[data-sg-preview-doc]` rescoping is part of the compiler
  output; build emits `<outDir>/_zudo-sg/preview.css`.
- #664: no host route stub is required for hydration; keep `pages/index.tsx`
  importing `_body-end-islands.tsx` and add the islands seed shim above.

## Historical upstream notes (verified against zfb 2.18.0 / zudo-doc 5.25.0)

The six findings from #673 were re-checked against the current release source
and reported to their owning public upstream tracker. **All six are now
closed**, fixed by zfb 2.18.0 and zudo-doc 5.25.0. Findings 1 and 3 were not
just closed on trust — they were independently measured on the packed
`fixtures/engine-host` foreign install against a zfb 2.17.0 control that
reproduced the original failure
([#707](https://github.com/Takazudo/zudo-sg/issues/707#issuecomment-5693363709)).
The other four rest on their release notes alone.

1. **zfb dev now seeds package-route islands — fixed, measured here.**
   `rebundle_islands` previously scanned the host `pages/` root only, so an
   island reachable only through an injected package route hydrated in build
   but not dev. Fixed by zfb 2.18.0, *"Seed the dev islands scanner with
   package-route entrypoints"*. #707 measured it directly on the packed
   foreign install: with the host-side seed shim removed, `ConfiguredPreviewApp`
   still registers in the dev islands manifest with no `islands.js` 404,
   against a 2.17.0 control that reproduced the original failure
   (`no "use client" islands found`, `islands.js` 404). Under the engine's
   `@takazudo/zfb ^2.18.0` peer floor the host's `@takazudo/zudo-sg/islands`
   seed shim (`pages/lib/_zudo-sg-islands.ts`) is now a no-op safety net, not
   a requirement, and stays for that reason. Tracked in
   [Takazudo/zudo-front-builder#3003](https://github.com/Takazudo/zudo-front-builder/issues/3003)
   (closed `completed`; landed via the implementing epic
   [#3010](https://github.com/Takazudo/zudo-front-builder/issues/3010)).
2. **zfb's hidden-directory staging allowlist — fixed, workaround retired.**
   `KNOWN_FIRST_PARTY_STAGING_DIRS` previously admitted only
   `.zudo-doc/routes-src`, so a different package-generated hidden staging
   root had no declaration path. Fixed by zfb 2.18.0, *"Stage injected-route
   entrypoints and their import closure as exact files"*. This side's
   `.zudo-doc/routes-src` staging workaround was retired in #708. Tracked in
   [Takazudo/zudo-front-builder#3004](https://github.com/Takazudo/zudo-front-builder/issues/3004)
   (closed `completed`; landed via the implementing epic
   [#3019](https://github.com/Takazudo/zudo-front-builder/issues/3019)).
3. **zfb's island scanner now resolves plugin virtual modules — fixed,
   measured here.** A `virtual:` re-export could previously be resolved by
   the bundler but was not scanner-reachable, so its `"use client"` component
   could have an SSR marker without a manifest entry. Fixed by zfb 2.18.0,
   *"Resolve plugin virtual modules in the islands scanner"*. #707 measured
   it directly on the same packed foreign install: `Counter`, reached only
   through `virtual:zudo-sg-registry`, now gets a manifest entry with no host
   seed, against the same 2.17.0 control (no manifest entry, dev islands
   bundle skipped). Tracked in
   [Takazudo/zudo-front-builder#3005](https://github.com/Takazudo/zudo-front-builder/issues/3005)
   (closed `completed`; landed via the implementing epic
   [#3010](https://github.com/Takazudo/zudo-front-builder/issues/3010), the
   same epic as finding 1).
4. **zfb's duplicate `Cache-Control` on plugin responses — never applicable
   here.** `dispatch_plugin` previously appended `Cache-Control: no-store`
   after plugin headers, producing duplicate `Cache-Control` fields when a
   plugin supplied one. Fixed by zfb 2.18.0, *"Stop duplicating
   `Cache-Control` when plugin middleware supplies a valid value"*. This repo
   never had a surface for the bug: grepping `src/`, `pages/`,
   `packages/styleguide/src/`, `zfb.config.ts`, and `scripts/` finds no
   plugin middleware. Nothing changed on this side because there was nothing
   to fix. Tracked in
   [Takazudo/zudo-front-builder#3006](https://github.com/Takazudo/zudo-front-builder/issues/3006)
   (closed `completed`; landed via the implementing epic
   [#3008](https://github.com/Takazudo/zudo-front-builder/issues/3008)).
5. **zudo-doc's `HeaderWithDefaults` sidebar-nodes override — fixed,
   workaround retired in code.** It previously always derived the
   mobile-drawer tree, so a route needing a custom tree had to bind a
   replacement host `Header`. Fixed by zudo-doc 5.25.0, which added an
   optional `sidebarNodes` prop to `HeaderWithDefaultsProps`. #711 removed
   the bound-`Header` workaround entirely (commit `e9f130d`, merged into
   `base/zudo-deps-bump`); every route now renders the package default
   header. Tracked in
   [zudolab/zudo-doc#4212](https://github.com/zudolab/zudo-doc/issues/4212)
   (closed `completed`; landed via the implementing epic
   [#4217](https://github.com/zudolab/zudo-doc/issues/4217)).
6. **zudo-doc no longer stages `routes-src` for published package
   routes — fixed, workaround retired.** The underlying node_modules
   virtual-module gap was fixed by zfb 2.16's direct virtual-module alias
   path, but zudo-doc 5.24.0 still copied the route tree into
   `.zudo-doc/routes-src`. Fixed by zudo-doc 5.25.0, which removed that
   project-local staging step. This side's copy was retired in #708, which
   found `.zudo-doc/` already absent from both the root and `doc/` worktrees
   (gitignored, never checked out) and removed the now-stale `.gitignore`
   entries. Tracked in
   [zudolab/zudo-doc#4213](https://github.com/zudolab/zudo-doc/issues/4213)
   (closed `completed`; landed via the implementing epic
   [#4222](https://github.com/zudolab/zudo-doc/issues/4222)).

## Upstream notes (re-verified against zfb 4.3.1 / zudo-doc 6.0.0)

The migration was checked against the pinned package manifests and published
runtime contracts. The earlier upstream findings above remain historical
records; the current integration uses the new runtime and stylesheet package
surfaces below.

- **zfb owns the host component runtime and utility compiler.** zfb 4.3.1
  exposes its zudo-react runtime, JSX entrypoints, island APIs, and the `css`
  command. Root and demo-ui components compile with that runtime; engine
  preview CSS is compiled by invoking the host's installed zfb CLI with its
  composed wind configuration.
- **zudo-doc 6 supplies CSS values and public wind candidates.** Its public
  exports include `theme.css` and `wind.json`; the theme stylesheet provides
  package custom-property values, while zfb composes its wind manifest with
  host and engine manifests. The prior alternate color-reset stylesheet and
  separately generated utility stylesheet are not part of the 6.0.0 package.
- **The `/tokens` route remains engine-owned and always injected.** It renders
  the three declared-default dashboards through the zdtp public dashboard
  component. The engine's client island dynamically loads the opaque Preact
  adapter; the server and zudo-react renderer never receive a Preact node.
  Preact remains a regular engine dependency for this adapter, not a host peer.
  (Superseded 2026-10-28, #1034: zdtp 0.9.0 mounts on zudo-react and the
  engine no longer depends on Preact.)
- **The engine package publishes `wind.json`.** `withZudoSg()` registers this
  manifest with the composed host `wind` config, replacing the earlier
  `safelist.css` export and standalone utility stylesheet. Engine-owned classes
  therefore do not rely on host source scanning.
- **Framework scope is unchanged for descriptor mode.** Module mode uses
  zudo-react stories on zfb; descriptor mode plus `externalPreview` remains
  framework-independent and keeps protocol v1.

These findings reaffirm the dated migration amendments to decisions 4, 8, 10,
13, and 14. The older details remain above for implementation history.
