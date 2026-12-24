# Dependency decisions

Why some dependencies look odd, and what must be checked before changing them.
Per-bump history lives in git history and the package CHANGELOGs.

## Pins and versions

- **`@takazudo/*` (zfb family, zudo-doc, zdtp, mdx-formatter, design-token-lint)** are
  first-party upstream packages. They are pinned exactly and bumped together by hand,
  never by Dependabot (`.github/dependabot.yml` ignores them). The engine's peer ranges
  are `^<root pin>`; `pnpm check:peer-floors` enforces that. A bug found in one of them is
  reported upstream rather than worked around here.
- **Node and pnpm** come from `mise.toml` and `packageManager`. Bump them deliberately,
  not as a side effect of another change.
- **`happy-dom` is exact.** 21.x changed iframe behavior: `iframe.contentDocument` stays
  null unless `enableIframePageLoading` is on, which the Vitest setups set. Check the
  iframe-based tests before moving it.
- **`msw` is exact** because `public/mockServiceWorker.js` is a generated copy whose
  version and checksum the tests assert. Regenerate the worker with every bump.
  `e2e/fixtures/msw-2.15.0-worker.js` is a real MSW 2 worker kept on purpose: the
  contact-preview e2e proves the upgrade from an already registered MSW 2 worker.
- **CodeMirror and Lezer keep ordinary caret ranges.** An old consumer lockfile can hold
  two copies of one of these packages, which breaks the Code panel
  ([#963](https://github.com/Takazudo/zudo-sg/issues/963)). The engine aliases them to one
  copy at build time (`packages/styleguide/src/plugins/editor-identity.ts`), so do not
  raise floors, pin or override them for such a report. This relies on zfb applying a
  plugin's alias inside `node_modules`, which `pnpm verify:retained-lezer-lock` proves.

## TypeScript runs as two packages

Workspaces declare `"typescript": "npm:@typescript/typescript6@^6"` and
`"@typescript/native": "npm:typescript@^7"`. `tsc` is the native TypeScript 7 compiler,
while `import "typescript"` resolves to the TypeScript 6 JS API, because TypeScript 7 has
no JS API yet. The external fixtures and the generated starter stay on plain TypeScript.

## Deliberate duplicates

- **`happy-dom` and `jsdom`.** happy-dom is the default test environment. The demo-ui
  Markdown sanitizer tests opt into jsdom because happy-dom does not exercise DOMPurify
  faithfully, and the `scripts/verify-*.mjs` proofs import jsdom directly.
- **Repeated declarations across workspaces.** Each workspace declares what its own
  sources import. Do not hoist them to the root.
- **Multiple versions of transitive packages** (`commander`, `entities`, `@types/unist`,
  `dom-accessibility-api`, ...) come from incompatible upstream ranges. Do not force them
  together with overrides.

## Declared but never imported

These look unused to a dependency detector but are required:

- `@codemirror/lang-markdown`: a required peer of `@takazudo/zudo-editor`, so the engine
  forwards it.
- `diff`, `katex`, `zod` (root and `doc/`), `@takazudo/zudo-doc-history-server`: peers of
  zudo-doc, loaded by its feature routes.
- `@takazudo/mdx-formatter`: run as a binary by lefthook and `scripts/run-b4push.sh`.
- `@takazudo/zudo-design-token-lint`: run through `pnpm lint:tokens`.
- `culori`: used by the contrast scripts and as an independent color oracle in the
  token-manifest tests.

## Known limitations

- **The Astro fixture resolves `svgo@4.1.0`** with `css-what`/`css-select` advisories
  ([#1188](https://github.com/Takazudo/zudo-sg/issues/1188)). Fixing it would force two
  majors under `svgo`, and the fixture is the source of the generated Astro starter, so it
  waits for an `svgo` release that includes
  [svg/svgo#2357](https://github.com/svg/svgo/pull/2357).
