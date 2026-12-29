# Changelog

All notable changes to `@takazudo/zudo-sg` are documented in this file.

The format is based on Keep a Changelog, and release notes are generated from the changelog MDX pages.

## [0.16.8] - 2026-12-29

Set `tokens.mode` to `"scoped"` and regenerate your manifest to see how a
custom property varies across selectors, layers and conditions. Existing
projects keep strict mode by default.

### Features

- The generated `UI_TOKEN_VARIANTS` list records each declaration's scope,
  priority and source location. The five token arrays keep unconditional
  `:root` defaults. The Tokens page also lists names without a root default.
- Import `readEffectiveToken` from `@takazudo/zudo-sg/token-dashboard` to
  inspect a custom property on a specific element. Pass a consuming property
  such as `row-gap` to see the value the browser computes for that property.

### Bug Fixes

- Built-in and external previews respect read-only tokens on both apply and
  clear, including after a fixture reset. Scoped manifests disable the
  name-based dev Apply endpoint.
- The standalone `@takazudo/zudo-sg/preview` entry can be imported without
  loading the ZFB plugin.

## [0.16.7] - 2026-12-26

This release keeps Code panel highlighting working when a host lockfile
installs more than one copy of CodeMirror or Lezer. It also raises the
engine's tested peer floors to ZFB 10.2.0, zudo-doc 19.3.1 and zdtp 0.12.0.
Update the `@takazudo/zfb*` packages, `@takazudo/zudo-doc` and
`@takazudo/zdtp` together with this release.

### Bug Fixes

- The routes plugin aliases every CodeMirror and Lezer import to one
  installed copy, so an old lockfile with duplicate copies no longer breaks
  highlighting in the Code panel. The build warns when no copy satisfies
  every version range.
- When the Code panel has a duplicate, every one of the five packages that
  is installed more than once is shared. Sharing only some of them could
  split another editor's own set.
- The shared copy is chosen with the ranges that other installed packages
  declare. A range that the installed copy already breaks no longer blocks
  the fix, and optionalDependencies count.
- The duplicate-copy warning names packages even when a copy has no version.
- Optional token groups no longer emit a missing-export warning when the
  host's generated manifest has no custom groups.

### Other Changes

- The peer ranges are now `^10.2.0` for the ZFB family, `^19.3.1` for
  `@takazudo/zudo-doc` and `^0.12.0` for `@takazudo/zdtp`.
- ZFB 10.2.0 fails the build on previously warned page, frontmatter, island
  and MDX cases.
- The generated starter picks up this engine release
  (`@takazudo/zudo-sg ^0.16.7`). New projects get it with the matching
  create-zudo-sg release.

## [0.16.6] - 2026-12-24

This release makes the `zudo-sg` CLI friendlier to run by hand. The library API
and the generated files are unchanged.

### Bug Fixes

- `zudo-sg --help` (also `-h` and `help`) prints usage and exits 0, and
  `zudo-sg --version` (also `-v`) prints the installed version. Before, both
  failed as an unknown command.
- A command now rejects arguments it does not accept. `gen-registry --chek`
  used to ignore the typo and rewrite the registry; it now fails with exit 1.
  `new-component` rejects unknown flags and extra positional arguments.
- A missing `zudo-sg.config.mjs` is reported by name, and a config whose
  `componentsRoots`, `registryOut`, `categoryOrder` or `barrelIndex` has the
  wrong shape lists each problem, instead of a raw `TypeError` or module error.
- Unexpected failures print a single `zudo-sg: …` line. Set `DEBUG=zudo-sg` to
  see the stack trace.
- `new-component` usage now reads `zudo-sg new-component …`, no longer prints an
  empty category list, and its next steps no longer mention this repository's
  own scripts.
- `gen-token-manifest` only treats a missing manifest file as "not generated
  yet"; other read errors such as a directory at that path are reported.

### Other Changes

- `@takazudo/zudo-sg/cli` exports the `ZudoSgConfig`, `ZudoSgComponentsRoot`
  and `ZudoSgTokensConfig` types, which `zudo-sg.config.mjs` JSDoc annotations
  already referenced.
- The generated starter picks up this engine release
  (`@takazudo/zudo-sg ^0.16.6`).

## [0.16.5] - 2026-12-23

This release raises the engine's tested peer floors to ZFB 10.1.0, zudo-doc
19.2.0 and zdtp 0.11.5. The engine API is unchanged. Update the
`@takazudo/zfb*` packages, `@takazudo/zudo-doc` and `@takazudo/zdtp` together
with this release.

### Other Changes

- The peer ranges are now `^10.1.0` for the ZFB family, `^19.2.0` for
  `@takazudo/zudo-doc` and `^0.11.5` for `@takazudo/zdtp`.
- ZFB 10.1.0 accepts the HTML `enterkeyhint` attribute in zudo-react, and
  `zfb build` finds a runtime hoisted by an npm workspace.
- zudo-doc 19.2.0 localizes more of the shell for Japanese sites, shows the
  page tree in the mobile drawer on pages outside a header category, and keeps
  the fixed sidebar and table-of-contents handles above the footer.
- The generated starter picks up this engine release
  (`@takazudo/zudo-sg ^0.16.5`). New projects get it with the matching
  create-zudo-sg release.
- There is no `feat:`, `fix:`, or breaking commit in this package since 0.16.4.
  The 0.x bump is a patch.

## [0.16.4] - 2026-12-21

This release moves the engine package's native TypeScript compiler alias from
7.0.2 to 7.1.2. The engine API and peer floors are unchanged. The TypeScript 6
compiler API alias stays in place.

### Other Changes

- The engine's `@typescript/native` development dependency is now
  `npm:typescript@^7.1.2`. The `typescript` import remains
  `npm:@typescript/typescript6@^6.0.2`.
- The generated starter picks up this engine release
  (`@takazudo/zudo-sg ^0.16.4`). New projects get it with the matching
  create-zudo-sg release.
- There is no `feat:`, `fix:`, or breaking commit in this package since 0.16.3.
  The 0.x bump is a patch.

## [0.16.3] - 2026-12-21

This release raises the tested peer floors to ZFB 10.0.1 and zudo-doc 19.1.1.
The engine API is unchanged. Hosts already on ZFB 10.0.0 and zudo-doc 19.0.1
can move to the new patch line.

### Other Changes

- The `@takazudo/zfb` peer floor is now `^10.0.1`, and the `@takazudo/zudo-doc`
  peer floor is now `^19.1.1`. Version 0.16.2 accepted `^10.0.0` and `^19.0.1`.
  The `@takazudo/zdtp` peer stays `^0.11.3`. The other peers do not change.
- The generated starter pins ZFB 10.0.1 and zudo-doc 19.1.1, and picks up this
  engine release (`@takazudo/zudo-sg ^0.16.3`). New projects get it with
  create-zudo-sg 0.5.6.
- There is no `feat:`, `fix:`, or breaking commit in this package since 0.16.2.
  The 0.x bump is a patch.

## [0.16.2] - 2026-12-20

This release lets a compact collection record where and why a project uses each item, and adds a short
static list mode for small collections. It also raises the tested zudo-doc peer floor to 19.0.1, whose Wind
manifest no longer emits an unlayered `.container` rule into host CSS.

### Features

- A collection item can carry a `reference` (`{ label, href }`) that points to a consumer story, a source
  file or a design reference, and the collection itself can carry one too. The `href` must be a site path
  before the base or an HTTPS URL; anything else fails the build with a `[zudo-sg] collections:` error.
- An item's `description` now states where and why the project uses it, and is shown in the server-rendered
  listing as well as in the details panel.
- `explorer: false` on a collection renders a short static list with native fragment links and no toolbar or
  details panel.

### Other Changes

- The `@takazudo/zudo-doc` peer floor is now `^19.0.1`. zudo-doc 19.0.1 drops the false `container`
  candidate from its Wind manifest, so hosts no longer receive Wind's unlayered `.container` width rules
  (zudolab/zudo-doc#4968). Hosts that set `wind.authoredClasses: { container: true }` only to suppress
  those rules can drop that setting.

## [0.16.1] - 2026-12-19

This release adds compact collections, an opt-in way to show a large set of small items, such as an icon
library, as one page per collection variant instead of one story per item. It also raises the tested peer
floors to ZFB 10.0.0, zudo-doc 19.0.0, and zdtp 0.11.3. ZFB 10 and zudo-doc 19 are majors, so this 0.x
release stays a patch only because the engine API itself is unchanged; hosts on ZFB 9 or zudo-doc 17
need to move to 10.0.0 and 19.0.0.

### Features

- A host can name a collections module with `collections: { module }` in `zudo-sg.config.mjs`. Each
  collection supplies its items (id, label, labels in other languages, keywords, group, description),
  its variants and a `render(item, { variant })` function. The engine does not depend on any icon
  library. `defineCollection` and the collection types are exported from `@takazudo/zudo-sg/collections`,
  and an invalid definition fails the build with a `[zudo-sg] collections:` error.
- The new `routes.collection` key (default `/collections/[collection]`) adds one page for the default
  variant and one page for each other variant. It can be renamed or set to `false`, and it is off when no
  collections module is configured, so existing hosts get no new routes.
- Each collection gets a sidebar category and a card above the `/components` filter.
- Without JavaScript, every item is a labelled cell that links to its own `#item-<id>` anchor; variant
  links and usage snippets work.
- One island per page adds filtering across ids, labels in every language and keywords (case-insensitive,
  NFKC, katakana matches hiragana), group chips, a persisted artwork size, keyboard navigation, and a
  details panel with the item at several sizes and copyable ID and snippets. The search text and
  selected item are kept in the URL. Below a 46rem content width the panel is a bottom sheet that keeps
  the focused cell visible.

### Other Changes

- The peers are `@takazudo/zfb ^10.0.0`, `@takazudo/zudo-doc ^19.0.0`, and `@takazudo/zdtp ^0.11.3`.
  Version 0.16.0 accepted `^9.1.0`, `^17.0.2`, and `^0.11.2`. The other peers do not change.
- The generated starter pins ZFB 10.0.0, zudo-doc 19.0.0, and zdtp 0.11.3, ships `mise.toml` for
  Node.js 26.15.0 and pnpm 12.29.0, and picks up this engine release (`@takazudo/zudo-sg ^0.16.1`).
  New projects get it with create-zudo-sg 0.5.4.
- ZFB 10.0.0 writes static output under decoded UTF-8 paths. Route URLs stay percent-encoded.
  This repository's page and content filenames are ASCII, so the current `dist/` layout does not
  change.

## [0.16.0] - 2026-12-17

This release moves the source code panel from the engine's own CodeMirror
modules to `createCodeEditor` from `@takazudo/zudo-editor/code`. The engine
no longer depends on CodeMirror or Lezer directly, and hosts now provide the
single CodeMirror stack that the code panel shares with zudo-editor.

### Breaking Changes

- The engine declares five required CodeMirror peerDependencies:
  `@codemirror/commands ^6.10.4`, `@codemirror/lang-markdown ^6.5.0`,
  `@codemirror/language ^6.12.4`, `@codemirror/state ^6.7.1`, and
  `@codemirror/view ^6.43.8`. Hosts upgrading from 0.15.2 must install these
  five packages themselves, for example
  `pnpm add @codemirror/commands@^6.10.4 @codemirror/lang-markdown@^6.5.0 @codemirror/language@^6.12.4 @codemirror/state@^6.7.1 @codemirror/view@^6.43.8`.
  (#1157)
- The engine no longer ships its own CodeMirror copy. Install the five peers
  once on the host so there is exactly one `@codemirror/view`; a second copy
  drops source-panel highlighting. (#1157)

### Features

- The source code panel mounts through `createCodeEditor` from
  `@takazudo/zudo-editor/code` (`@takazudo/zudo-editor ^0.1.5`), which brings
  the TSX and CSS languages and the `--sg-code-*` theme. (#1157)

### Other Changes

- The engine's direct dependencies on `@codemirror/commands`,
  `@codemirror/lang-css`, `@codemirror/lang-javascript`,
  `@codemirror/language`, `@codemirror/state`, `@codemirror/view`, and
  `@lezer/highlight` are removed, and the workspace override that pinned
  `@codemirror/view` to 6.44.3 is gone.
- The generated starter declares the same five CodeMirror peers and picks up
  this engine release (`@takazudo/zudo-sg ^0.16.0`).

## [0.15.2] - 2026-12-16

This release pins ZFB 9.1.0, zudo-doc 17.0.2, and zdtp 0.11.2, and raises
the tested peer floors to those versions. Node.js 26.15.0 and pnpm 12.29.0
are the toolchain pins. The floors stay inside the 0.15.0 majors.

### Other Changes

- The peers are `@takazudo/zfb ^9.1.0`, `@takazudo/zudo-doc ^17.0.2`, and
  `@takazudo/zdtp ^0.11.2`. Version 0.15.1 accepted `^9.0.3`, `^17.0.1`, and
  `^0.11.1`.
- The generated starter pins ZFB 9.1.0, zudo-doc 17.0.2, and zdtp 0.11.2,
  and picks up this engine release (`@takazudo/zudo-sg ^0.15.2`). Its Node.js
  engine is `>=26.15.0 <27` and its package manager is pnpm 12.29.0.
- zudo-doc 17.0.2 requires Node.js `>=26.15.0` and ZFB peers `^9.1.0`. Its
  published CSS includes the zudo-wind elevation rings. history-server 17.0.2
  moves `engines.node` to the same floor. zdtp 0.11.2 keeps its optional
  `@takazudo/zfb` peer at `^9.0.1` and does not change the package API.
- The engine package build uses Vite+ (`vp pack`) so published island modules
  stay in the tarball.
- There are no `feat:` or `fix:` commits since 0.15.1, and no breaking
  commit. The 0.x patch records the peer-floor pins and the package build.

## [0.15.1] - 2026-12-14

This release raises the tested peer floors to ZFB 9.0.3, zudo-doc 17.0.1,
and zdtp 0.11.1. The floors stay inside the 0.15.0 majors.

### Other Changes

- The peers are `@takazudo/zfb ^9.0.3`, `@takazudo/zudo-doc ^17.0.1`, and
  `@takazudo/zdtp ^0.11.1`. Version 0.15.0 accepted `^9.0.1`, `^17.0.0`, and
  `^0.11.0`.
- The generated starter pins ZFB 9.0.3, zudo-doc 17.0.1, and zdtp 0.11.1,
  and picks up this engine release (`@takazudo/zudo-sg ^0.15.1`).
- zudo-doc 17.0.1 keeps the `sidebar-tree-island` subpath. Its ZFB peers are
  `^9.0.3`. history-server 17.0.1 has no package-specific changes. zdtp
  0.11.1 does not change the package API.
- There are no `feat:` or `fix:` commits since 0.15.0, and no breaking
  commit. The 0.x patch records the peer-floor pins.

## [0.15.0] - 2026-12-12

This release moves the engine onto ZFB 9.0.1, zudo-doc 17.0.0, and zdtp
0.11.0, and narrows the peer ranges to those majors.

### Breaking Changes

- The peers are `@takazudo/zfb ^9.0.1`, `@takazudo/zudo-doc ^17.0.0`, and
  `@takazudo/zdtp ^0.11.0`. Version 0.14.1 accepted `^8.3.0`, `^16.0.1`,
  and `^0.10.5`. (#1136)

### Other Changes

- The generated starter pins ZFB 9.0.1, zudo-doc 17.0.0, and zdtp 0.11.0,
  and picks up this engine release.
- ZFB 9 changes adapter-mode `zfb preview` for the Cloudflare adapter. The
  engine and the generated starter do not use that adapter, so no migration
  is needed.
- zudo-doc 17 registers loader plugins only for enabled optional peers.
- The release and publish workflows use `actions/setup-node` 7.2.0. (#1116)
- There are no `feat:` or `fix:` commits since 0.14.1. The 0.x minor records
  the narrowed peer ranges.

## [0.14.1] - 2026-12-09

This release prunes unused catalog sprite symbols and moves the tested
toolchain to ZFB 8.3.0, zudo-doc 16.0.1, and zdtp 0.10.5.

### Bug Fixes

- Catalog thumbnails drop SVG symbols the tile does not reference. A fill,
  filter, or mask on a kept symbol's start tag still keeps the symbol it
  names. The sprite-catalog install check installs the packed tarball.
  (#1130)

### Other Changes

- The public styleguide host is `zudo-sg.zudolab.dev`. (#1129)
- The tested peer floors are `@takazudo/zfb ^8.3.0`,
  `@takazudo/zudo-doc ^16.0.1`, and `@takazudo/zdtp ^0.10.5`.
- The generated starter pins ZFB 8.3.0, zudo-doc 16.0.1, and zdtp 0.10.5,
  and picks up `@takazudo/zudo-sg ^0.14.1`.
- zudo-doc 16.0.1 and history-server 16.0.1 have no breaking API.
  history-server 16.0.1 has no package-specific changes. zdtp 0.10.5 adopts
  ZFB 8.3.0 inside that package and keeps its optional zfb peer at `^8.0.0`.

## [0.14.0] - 2026-12-08

This release requires Node.js 26.13.1 and moves the engine onto ZFB 8.2.0,
zudo-doc 16.0.0, and zdtp 0.10.4.

### Breaking Changes

- `engines.node` is `>=26.13.1 <27`. Version 0.13.3 accepted Node.js 24
  (`>=24 <25`).
- The tested `@takazudo/zudo-doc` peer is `^16.0.0`. zudo-doc 16 requires
  Node.js 26.13.1. Tag IDs and labels are separate: an ID matches
  `^[a-z0-9]+(?:-[a-z0-9]+)*$` and is the tag-page URL. The
  `loadTagsForLocale` and `tagVocabulary` chrome slots are removed.

### Other Changes

- The tested peer floors are `@takazudo/zfb ^8.2.0`,
  `@takazudo/zudo-doc ^16.0.0`, and `@takazudo/zdtp ^0.10.4`.
- The generated starter pins ZFB 8.2.0, zudo-doc 16.0.0, and zdtp 0.10.4,
  and picks up this engine release.
- There are no `feat:` or `fix:` commits since 0.13.3. The 0.x minor records
  the Node.js floor, which drops Node.js 24.

## [0.13.3] - 2026-12-02

This release moves the styleguide engine and its generated starter onto ZFB
8.1.4, zudo-doc 15.0.3, and zdtp 0.10.3.

### Other Changes

- The tested peer floors are `@takazudo/zfb ^8.1.4`,
  `@takazudo/zudo-doc ^15.0.3`, and `@takazudo/zdtp ^0.10.3`.
- The generated starter pins ZFB 8.1.4, zudo-doc 15.0.3, and zdtp 0.10.3,
  and picks up this engine release.
- There are no `feat:` or `fix:` commits since 0.13.2. The changes are the
  toolchain pin updates.

## [0.13.2] - 2026-12-01

This release brings the styleguide engine and its generated starter onto the
current ZFB 8 and zudo-doc 15 toolchain.

### Other Changes

- The tested peer floors are `@takazudo/zfb ^8.1.2`,
  `@takazudo/zudo-doc ^15.0.2`, and `@takazudo/zdtp ^0.10.2`.
- The generated starter pins ZFB 8.1.2, zudo-doc 15.0.2, and zdtp 0.10.2,
  and picks up this engine release.
- Updates the CodeMirror view and language packages used by the code panel.

## [0.13.1] - 2026-11-30

This release follows the zfb 8.1.0, zudo-doc 15.0.1, and zdtp 0.10.1
releases. There are no engine API changes; hosts upgrade those installs
together with the engine.

### Other Changes

- The `@takazudo/zfb` peer is now ^8.1.0 (was ^8.0.0). zfb 8.1.0 only adds
  the opt-in `injectHeadAssets = false` page export for SSR responses.
- The `@takazudo/zudo-doc` peer is now ^15.0.1 (was ^15.0.0).
- The `@takazudo/zdtp` peer is now ^0.10.1 (was ^0.10.0).
- The generated create-zudo-sg template pins zfb 8.1.0, zudo-doc 15.0.1,
  zdtp 0.10.1, and this engine release.

## [0.13.0] - 2026-11-29

This release moves the engine onto zfb 8.0.0, zudo-doc 15.0.0, and zdtp 0.10.0.
Hosts upgrade those installs together with the engine. Pages read collections
from the per-request content view. There is no compatibility shim for the
removed global content helpers.

### Breaking Changes

- The `@takazudo/zfb` peer is now ^8.0.0 (was ^7.2.0). zfb 8 removes
  `getCollection`, `getEntry`, and the snapshot helpers. Read
  `ctx.content` (`list`, `get`, `prepare`, `readSource`). Content identity
  is `entry.id`. `getStaticProps` must return `{ props }`. Node.js 24 is
  required.
- The `@takazudo/zudo-doc` peer is now ^15.0.0 (was ^14.0.0). Route chrome
  is built with `createChromeLoader` from the request's content view.
  `createRouteContext` takes `{ stableDocs }`. `loadTagsForLocale` receives
  the docs bridge. `slug` on a docs entry is `id`.
- The `@takazudo/zdtp` peer is now ^0.10.0 (was ^0.9.10). It accepts only
  zfb ^8.0.0.

### Other Changes

- The README install line and the generated starter follow the new floors.
- The starter's host bindings use `defineChromeBindings`.

## [0.12.0] - 2026-11-24

This release moves the engine onto zfb 7.2.0, zudo-doc 14.0.0, and zdtp 0.9.10.
Hosts upgrade those installs together with the engine. zudo-doc 14 removes
`claudeResources` and `codexResources`; publish the same files with `docSources`.

### Breaking Changes

- The `@takazudo/zudo-doc` peer is now ^14.0.0 (was ^13.0.1). zudo-doc 14
  requires the ZFB 7.2.0 family. `claudeResources` and `codexResources` are
  gone, with no compatibility shim. Use `docSources` and the `claude-code`
  or `codex` preset. Old routes such as `/docs/claude-skills/` are not
  redirected; the pages live under the source mount, for example
  `/docs/claude/skills/`.
- The `@takazudo/zfb` peer is now ^7.2.0 (was ^7.1.0). zfb 7.1.0 hosts are no
  longer supported. Production routing is unchanged. 7.2.0 adds dev-only
  trailing-slash dispatch, dev 404 reasons, and an opt-in provenance trace.
- The `@takazudo/zdtp` peer is now ^0.9.10 (was ^0.9.9).

### Other Changes

- The README install line and the generated starter follow the new floors.

## [0.11.0] - 2026-11-19

This release moves the engine onto zfb 7.1.0, zudo-doc 13.0.1, and zdtp 0.9.9.
Hosts upgrade those installs together with the engine. The public API is
otherwise unchanged.

### Breaking Changes

- The `@takazudo/zfb` peer is now ^7.1.0 (was ^7.0.0). zfb 7.0.0 hosts are no
  longer supported. ZFB 7.1.0 publishes the Linux arm64 npm CLI and CSS
  carrier again. Linux x64, macOS, and Windows npm installs are unchanged.
- The `@takazudo/zudo-doc` peer is now ^13.0.1 (was ^13.0.0). zudo-doc 13.0.1
  requires the ZFB 7.1.0 family.
- The `@takazudo/zdtp` peer is now ^0.9.9 (was ^0.9.8).

### Other Changes

- The README install line and the generated starter follow the new floors.

## [0.10.0] - 2026-11-16

This release moves the engine onto zfb 7, zudo-doc 13, and zdtp 0.9.8.
Hosts upgrade those installs together with the engine. The public API is
otherwise unchanged.

### Breaking Changes

- The `@takazudo/zfb` peer is now ^7.0.0 (was ^6.0.1). zfb 6 hosts are no
  longer supported. ZFB 7 suspends the Linux arm64 npm CLI and CSS carrier;
  Linux x64, macOS, and Windows npm installs are unchanged.
- The `@takazudo/zudo-doc` peer is now ^13.0.0 (was ^10.0.3). zudo-doc 12
  and earlier are no longer supported. zudo-doc 11 removed `findInPage`;
  leaving that key set throws from 12 onward.
- The `@takazudo/zdtp` peer is now ^0.9.8 (was ^0.9.5). A design-token panel
  on zfb 7 needs zdtp 0.9.8 or newer.

### Bug Fixes

- Release finalization reads a GitHub Release back by tag and retries when
  the list lags behind a confirmed create.
- A publisher run id from the dispatch answer is kept when the follow-up
  run lookup answers HTTP 5xx.

### Other Changes

- The README install line and the generated starter follow the new floors.

## [0.9.5] - 2026-11-12

This release ships through the hardened release coordinator. The engine's
runtime behaviour is unchanged from 0.9.4; only how the package is verified,
tagged and published changed.

### Bug Fixes

- The publish job now succeeds as soon as `pnpm publish` succeeds; waiting for
  the registry to show the version moved to GitHub Release finalization, so a
  slow registry no longer turns a successful publication red.
- Release tagging re-checks the tag, `main` and the registry immediately before
  writing, reuses a tag already at the same commit, and refuses any other
  commit.
- The coordinator reuses an in-flight or successful publish run for the tag and
  records the exact run it started.

## [0.9.4] - 2026-11-12

This release moves the zdtp peer floor to the 0.9.5 patch the engine is now
tested against. zdtp 0.9.5 changes only upstream release tooling, so the
engine's runtime behaviour is unchanged from 0.9.3.

### Other Changes

- The `@takazudo/zdtp` peer is now `^0.9.5` (was `^0.9.4`).

## [0.9.3] - 2026-11-12

This release is the first one published through npm Trusted Publishing
(GitHub OIDC) with no long-lived npm token. The package contents are
unchanged from 0.9.2.

### Other Changes

- The publish workflow authenticates to npm only through Trusted Publishing
  and keeps `--provenance`; no workflow reads an npm token.
- Releases run through a shared release helper and a hosted `release.yml`
  coordinator that verifies the candidate commit, tags it, dispatches the
  publisher, and creates the GitHub Release from this changelog.

## [0.9.2] - 2026-11-11

This release raises the engine's tested peer floors to the published
zudo-doc 10.0.3 and zdtp 0.9.4 patches. Those tarballs are pin, peer, and
declaration changes, with no engine product-code change.

### Other Changes

- The `@takazudo/zudo-doc` peer is now `^10.0.3` (was `^10.0.1`).
- The `@takazudo/zdtp` peer is now `^0.9.4` (was `^0.9.3`).

## [0.9.1] - 2026-11-11

This release fixes first-paint theme packs on host pages and engine catalog
routes, and raises the zudo-doc peer floor to the published 10.0.1 patch.

### Bug Fixes

- Host pages and engine catalog routes server-render the configured theme pack
  (`data-theme-pack` plus the theme-pack bootstrap), so a first load of `/`,
  `/docs/versions`, and the catalog no longer paints Classic when the host
  selected another pack.

### Other Changes

- The `@takazudo/zudo-doc` peer is now `^10.0.1` (was `^10.0.0`).
- Engine tooling moves to Vite 8.3.7, Vitest 5.1.0, and happy-dom 21.0.4.
- Remaining Dependabot and package bumps land with this release; MSW stays at
  2.15.0 so the site bundle keeps resolving.

## [0.9.0] - 2026-11-10

This release moves the engine onto zfb 6 and zudo-doc 10. The engine's public
API is unchanged. Hosts upgrade by moving their zfb, zudo-doc, and zdtp
installs to the new peer floors.

### Breaking Changes

- The `@takazudo/zfb` peer is now ^6.0.1 (was ^5.2.2). zfb 5 hosts are no
  longer supported. zfb 6 bundles with Rolldown only, so `ZFB_BUNDLER`,
  `ZFB_ROLLDOWN_PROTOTYPE`, and `ZFB_ESBUILD_BIN` must stay unset.
- The `@takazudo/zudo-doc` peer is now ^10.0.0 (was ^9.1.4). zudo-doc 9 hosts
  are no longer supported. `themePack: "default"` is now an alias for
  Graphite, and Classic is `themePack: "classic"`.
- The `@takazudo/zdtp` peer is now ^0.9.3 (was ^0.9.0).

### Bug Fixes

- Token dashboards follow the active theme pack's preview colors when that
  pack ships a stylesheet, so a Graphite page and its dashboards share one
  background. zudo-doc 10 also scopes the preview panel mount id to the
  active pack (`storagePrefix--pack`).

### Other Changes

- The README install line and peer list follow the new floors.

## [0.8.3] - 2026-11-07

A patch release that moves the engine's tested zudo-doc peer floor to the
current release. No engine code changed.

### Other Changes

- The `@takazudo/zudo-doc` peer is now ^9.1.4 (was ^9.1.3). zudo-doc 9.1.4 has
  no package-specific changes; its peers on the zfb 5.2.2 family and zdtp are
  unchanged.

## [0.8.2] - 2026-11-06

A patch release that moves the engine's tested peer floors to the current
zfb and zudo-doc releases. No engine code changed.

### Other Changes

- The `@takazudo/zfb` peer is now ^5.2.2 (was ^5.1.5). zfb 5.2.x includes the
  5.2.2 client-router fixes: form submission now matches native browser
  behavior (encoding, form ownership, controls that shadow form properties),
  and SVG/xlink URLs resolve against the document base.
- The `@takazudo/zudo-doc` peer is now ^9.1.3 (was ^9.1.1). 9.1.3 requires
  the zfb 5.2.2 family.

## [0.8.1] - 2026-10-30

A patch release that makes token dashboard failures easier to diagnose and
picks up the zudo-doc 9.1.1 fix.

### Bug Fixes

- The token dashboard now tells an adapter import failure apart from a mount
  failure. An import failure still shows "Unable to load declared token
  defaults"; a mount failure clears any partial DOM and shows its own message.
  Both log the underlying error to the console instead of discarding it.

### Other Changes

- The `@takazudo/zudo-doc` peer is now ^9.1.1 (was ^9.1.0), picking up the
  9.1.1 fix for the `categoryMatch` regression with dash satellite
  directories.

## [0.8.0] - 2026-10-28

This release moves the engine onto zdtp 0.9, which renders with zfb's
zudo-react runtime instead of Preact. The engine's public API is unchanged.
Hosts upgrade by moving their zdtp and zudo-doc installs to the new peer
floors.

### Breaking Changes

- The `@takazudo/zdtp` peer is now ^0.9.0 (was ^0.8.7). zdtp 0.8 hosts are no
  longer supported.
- The `@takazudo/zudo-doc` peer is now ^9.1.0 (was ^9.0.0).

### Other Changes

- The token dashboard adapter mounts through zdtp's `mountTokenDashboard` on
  the host's zudo-react runtime. The engine no longer depends on `preact`, so
  a host's install graph needs no Preact at all.
- The packed-install verifier proves the host graph is Preact-free and that
  the host, the engine and zdtp share one `@takazudo/zfb`. Its Chromium
  fallback also finds newer Playwright builds unpacked to `chrome-linux64/`.
- The README install line and peer list follow the new floors.

## [0.7.0] - 2026-10-27

This release moves the engine onto zudo-doc 9. The engine's public API is
unchanged. Hosts upgrade by moving their zudo-doc, zfb and zdtp installs to the
new peer floors.

### Breaking Changes

- The `@takazudo/zudo-doc` peer is now ^9.0.0 (was ^8.1.0). zudo-doc 9 makes
  Graphite the default theme pack when `themePack` is omitted; hosts that want
  to keep the Classic look set `themePack: "default"` explicitly.
- The `@takazudo/zfb` peer is now ^5.1.5 (was ^5.1.2) and the `@takazudo/zdtp`
  peer is now ^0.8.7 (was ^0.8.6).

### Other Changes

- The README install line and peer list follow the new floors.

## [0.6.0] - 2026-10-25

This release moves the engine onto the zfb 5 and zudo-doc 8 toolchain. The
engine's public API is unchanged. Hosts upgrade by moving their zfb and
zudo-doc installs to the new peer floors.

### Breaking Changes

- The `@takazudo/zfb` peer is now ^5.1.2 (was ^4.5.3). zfb 5 requires Node 24,
  so hosts on Node 22 must upgrade Node first.
- The `@takazudo/zudo-doc` peer is now ^8.1.0 (was `^6.2.0 || ^7.0.0`). The
  zudo-doc 6.2.0 / Node 22 compatibility window is retired, and the engine is
  no longer tested against zudo-doc 6 or 7. `@takazudo/zdtp` stays at ^0.8.6.

### Other Changes

- The README install line and peer list follow the new floors.

## [0.5.6] - 2026-10-19

This maintenance release lets hosts adopt zudo-doc 7 without dropping hosts that
stay on zudo-doc 6.2.0 and Node 22. The public API is unchanged.

### Features

- The `@takazudo/zudo-doc` peer is now `^6.2.0 || ^7.0.0` (was ^6.2.0), so
  hosts can install zudo-doc 7.0.0. zudo-doc 7 itself requires Node 24 and
  KaTeX `^0.18.2 || ^0.19.0`; hosts that stay on zudo-doc 6.2.0 keep Node 22
  and KaTeX 0.16.x. Every PR re-checks the 6.2.0 lane on Node 22.

### Other Changes

- The `@takazudo/zfb` peer floor is now ^4.5.3 (was ^4.5.2), matching the zfb
  release the engine is built and tested against. `@takazudo/zdtp` stays at
  ^0.8.6.

## [0.5.5] - 2026-10-16

This maintenance release raises the zfb and zudo-doc peer floors to the
versions the engine is built and tested against. The public API is unchanged.

### Other Changes

- The `@takazudo/zfb` peer floor is now ^4.5.2 (was ^4.4.0) and the
  `@takazudo/zudo-doc` peer floor is now ^6.2.0 (was ^6.1.1).
  `@takazudo/zdtp` stays at ^0.8.6. Hosts on older versions need to upgrade
  them together with the engine.

## [0.5.4] - 2026-10-13

This maintenance release raises the zfb peer floor to the version the engine is
built and tested against. The public API is unchanged.

### Other Changes

- The `@takazudo/zfb` peer floor is now ^4.4.0 (was ^4.3.3).
  `@takazudo/zudo-doc` stays at ^6.1.1 and `@takazudo/zdtp` at ^0.8.6. Hosts on
  an older zfb need to upgrade it together with the engine.
- Fragment-history navigation is covered end to end under zfb 4.4.0: Back
  restores the page behind a browser-created hash entry, and the following
  Forward is reported as a forward navigation.

## [0.5.3] - 2026-10-13

This maintenance release fixes catalog-root resolution beneath a symlinked
directory and raises the first-party peer floors to the versions the engine is
built and tested against. The public API is unchanged.

### Bug Fixes

- A configured catalog root can now sit beneath a symlinked ancestor directory,
  such as a checkout reached through a symlink. A symlink at the root itself,
  including a dangling one, and any symlink below the root are still rejected.
  Missing output directories are created only after a successful capture, and
  component walks use the platform path root so a Windows drive prefix is not
  skipped.

### Other Changes

- Peer floors now follow the newest first-party releases: `@takazudo/zfb`
  ^4.3.3 (was ^4.3.1) and `@takazudo/zudo-doc` ^6.1.1 (was ^6.0.0).
  `@takazudo/zdtp` stays at ^0.8.6. Hosts on older zfb or zudo-doc versions
  need to upgrade those together with the engine.

## [0.5.2] - 2026-10-12

This maintenance release raises the minimum versions of the engine's CodeMirror
and Lezer runtime dependencies and documents how hosts recover from a stale
Lezer lockfile. The public API is unchanged.

### Other Changes

- Raise the runtime dependency minimums to `@codemirror/view` ^6.43.14 and
  `@lezer/highlight` ^1.2.5, so fresh installs resolve the versions the code
  panel is tested against.
- The README now explains how a host lockfile that keeps an older
  `@lezer/common` breaks code-panel highlighting, and how `pnpm dedupe`
  fixes it.
- Development tooling only: TypeScript checks now run on the native
  TypeScript 7 compiler through the TypeScript 6 API, and test dependencies
  were updated (`@testing-library/jest-dom` 7, `@types/node` 22.20.5).

## [0.5.1] - 2026-10-12

This release adds an opt-in, same-origin external preview runtime contract with
stricter catalog checks, so a host can render React 19 fixtures in its own
external document. It also fixes preview lifecycle bugs and updates the engine's
dependencies after a security audit. Existing module stories and
framework-free descriptors keep their current behavior.

### Features

- New `@takazudo/zudo-sg/preview/external-runtime`, `preview/runtime`,
  `registry/external-catalog`, and `registry/external-catalog-node` exports
  define a strict external preview and catalog contract: fixture identity,
  serializable controls, ready/request-ready replay, height, theme, the token
  bridge, live CSS, visible errors, and deterministic cleanup. React and
  ReactDOM stay inside the host's external fixture document; the engine does not
  depend on them.
- External fixtures keep their root, hooks, focus, and editor state through
  props updates and ordinary prop Reset. A separate full fixture reset remounts
  fixture resources but keeps the current controls, theme, token edits, and
  live CSS.
- External catalog generation checks descriptor slugs and variant IDs, loader
  keys, displayed-source keys, and thumbnail keys against each other. Thumbnails
  must be real captures of the named fixture or carry an explicit placeholder
  or failed-capture state. Descriptor sources can be shown in the real code
  panel.

### Bug Fixes

- Reject sparse or malformed external catalog manifests, and messages from the
  wrong origin or window or with stale document or variant identity.
- Keep owner-scoped live CSS when an iframe becomes ready again, recover
  external fixtures with the current preview state, and keep render errors
  reported during fixture updates visible.
- Keep mixed-property batches together when the preview token panel resets.
- Restore code-panel syntax highlighting with a CodeMirror/Lezer update that
  resolves one shared Lezer identity (`@codemirror/language` 6.13.1,
  `@codemirror/state` 6.7.6, `@codemirror/commands` 6.11.1). Hosts that keep
  an older `@lezer/common` in their own lockfile should run `pnpm dedupe`.
- Fix security advisories in development and test dependencies, including the
  move from Happy DOM 16 to 20.

## [0.5.0] - 2026-10-12

This release ports the styleguide engine to zfb 4.3.1 and zudo-doc 6.0.0.
Catalog, preview, descriptor mode, and token editing remain available on the
new renderer and CSS pipeline.

### Breaking Changes

- Hosts must use zfb 4.3.1 or later in the 4.x line, zudo-doc 6.0.0 or later in
  the 6.x line, and zdtp 0.8.6 or later in the 0.8.x line. Story renderers and
  engine route components use zudo-react instead of Preact. Hosts should follow
  the zfb 4 and zudo-doc 6 migration guides before upgrading.
- The engine now publishes a `wind.json` utility manifest in place of its
  Tailwind safelist stylesheet. Host wind configuration must include the engine
  manifest and its declared CSS variables; the old Tailwind source and theme
  directives no longer generate engine utilities.

### Features

- Render the catalog, thumbnails, detail workbench, preview frames, and search
  islands with zudo-react. Descriptor mode and external preview routes retain
  their framework-free data and message contracts.
- Compile the isolated preview stylesheet through the `zfb css` CLI with
  preview-root scoping, preserving the preview URL and host override behavior.
- Keep `/tokens` available through a client-mounted zdtp dashboard adapter with
  a truthful server-rendered loading shell. The engine owns the adapter's
  Preact dependency; hosts do not need a Preact renderer.

### Bug Fixes

- Serve preview CSS correctly from a host mounted under a non-root base path in
  both development and preview mode.
- Activate the engine-route preview token panel after hydration so early clicks
  and SPA navigation keep working in packed foreign hosts.

## [0.4.1] - 2026-09-27

This release replaces the code panel's fixed dark editor theme with an
engine-owned theme that meets WCAG AA text contrast, follows the page's light
or dark scheme, and exposes the editor colors as host-overridable tokens.

### Features

- Color the code panel's CodeMirror editors from 16 `--sg-code-*` custom
  properties (background, text, gutter, active line, selection, cursor, and
  nine syntax roles). Their defaults are `light-dark()` pairs chosen so every
  text and syntax color reaches at least 4.5:1 against the surface it sits on,
  so the editor is light on light pages, dark on dark pages, and switches when
  the page theme toggles. Override any token on `:root` to match the host's
  palette.
- Highlight the active line and its gutter number in the editable Live CSS
  editor. The read-only source view is unchanged.
- Add an `extensions` option to `SourceEditor` for hosts that mount it
  directly. The engine theme is low precedence, so a host-supplied CodeMirror
  theme wins on conflicting rules. It is read once at mount, like `value`.

### Bug Fixes

- The editor gutter and comment text no longer fall below WCAG AA contrast:
  the previous `oneDark` theme drew them at 3.86:1 and stayed dark on light
  pages. `@codemirror/theme-one-dark` is no longer a dependency.

## [0.4.0] - 2026-09-27

This release lets a non-Preact host adopt the catalog, nav, search, and
detail-page chrome while keeping full ownership of the preview document, and
carries two behavior changes to defaults set by earlier releases. It also
makes the detail page's code panel keyboard- and screen-reader-operable and
requires the zdtp release that keeps the preview token panel working across
SPA navigation.

### Features

- Add a second registry source, `registry: { mode: "descriptor", module }`:
  plain-data `StoryDescriptor`/`ThumbnailDescriptor` metadata in place of
  `*.stories.tsx` files with `render` functions, validated at build time with
  named, indexed error messages.
- Add `externalPreview: { url, trailingSlash? }`, a host-served preview
  document that replaces the in-engine `/components/preview` route. Required
  in descriptor mode; optional in module mode.
- Version the preview iframe postMessage contract as protocol v1 (`v: 1`,
  legacy messages with no `v` still accepted) and publish it as the
  framework-free leaf module `@takazudo/zudo-sg/preview/messages`, so an
  `externalPreview` document can implement it without depending on Preact.
- Add `routes.componentsPreview: false` and `routes.tokens: false` opt-outs,
  plus an implied `tokens` opt-out in descriptor mode when no token manifest
  is configured.
- Extend `DetailWorkbench` with host-controlled props (`selection`, `theme`,
  `previewParams`, `sizing`, `toolbar`) so a foreign host can drive the
  detail-page chrome directly instead of only reaching it through the
  engine's own detail route.
- Make the code panel accessible: the variant tablist is named
  "Source variant", uses a roving tabindex, and moves and activates the
  selection with the arrow keys, Home and End. The source region is a labelled
  tabpanel, and both CodeMirror editors are named (`Source code for {story}: {variant}`,
  `Live CSS for {story}`). `SourceEditor` gains an optional
  `label` prop, and the regions carry stable `data-sg-code-region` hooks.

### Bug Fixes

- Raise the `@takazudo/zdtp` peer floor to `^0.8.5`. It picks up the upstream
  fixes for a panel root left empty by an SPA remount and for a fresh mount
  that briefly persisted a closed state, so the preview token panel keeps
  working across host and engine navigation and reloads.
- Skip preview posts from an opaque origin.
- Reserve the external preview slug and align tokens-route detection.
- Keep the code panel's tab selection and tabpanel labelling on the variant
  actually shown when the stored variant no longer matches a tab.

### Breaking Changes

- `withZudoSg()`'s `headerTokenTrigger` option now defaults to whether the
  preview token panel is actually wired (`zdtpApplyProxy.tabsModule` set),
  rather than defaulting to `true` unconditionally. A host that never wired
  the apply proxy's tabs module no longer gets a header button that opened
  nothing; setting `headerTokenTrigger: true` explicitly still forces it on
  (with a one-time console warning when the panel isn't wired).
- A standalone `DetailWorkbench` (driven directly, outside the engine's own
  detail route) now defaults `toolbar.codePanel` and `toolbar.tokenPanel` to
  `false`. The engine's own detail route is unaffected — it opts both back
  in explicitly — but existing direct consumers of `DetailWorkbench` that
  relied on those controls appearing by default must now pass
  `toolbar: { codePanel: true, tokenPanel: true }`.

See [Descriptor mode & external preview](/docs/reference/descriptor-mode) for
the full contract and a minimal framework-free preview-frame example.

## [0.3.6] - 2026-09-25

This release updates the supported zfb toolchain to 2.20.3 so staged
workspace packages share one Preact runtime during server rendering.

### Bug Fixes

- Raise the zfb peer floor to `^2.20.3`, picking up the upstream fix for
  hooks and provider context in package-owned routes.
- Align the documented installation command and verified starter toolchain
  with the updated zfb runtime and Markdown packages.

## [0.3.5] - 2026-09-25

This release makes the public preview trigger reliable during SPA navigation
and keeps story detail routes distinct from the iframe preview endpoint.

### Bug Fixes

- Capture clicks on a visible preview-token header trigger before the load
  island is ready, then replay the pending toggle exactly once.
- Allocate distinct story slugs when a default or custom preview endpoint
  occupies a component detail URL. Route options now stay consistent across
  the catalog, detail pages, and host registry.

### Verification

- Exercise the packed engine in an independent host, including a deterministic
  early-click browser check and rendered story identities for default and
  custom preview routes.

## [0.3.4] - 2026-09-24

This release aligns the engine's peer requirements with the tested zfb,
zudo-doc, and zdtp versions. It also updates the GitHub Actions dependencies
used by the publish workflow.

## [0.3.3] - 2026-09-23

### Bug Fixes

- Preserve a host's semantic colors in inline component thumbnails. The engine
  no longer replaces them with demo-specific palette variables, so hosts with
  their own palette names need no local stylesheet override.

## [0.3.2] - 2026-09-23

### Features

- Configure an ordered host-owned vocabulary with `tokens.spec` for palette,
  semantic colors, spacing, fonts, and sizes. CSS supplies values, while the
  spec controls groups, labels, controls, options, units, and previews.
- Carry custom token metadata into the dashboard and preview panel, including
  sparse palettes and unrelated CSS variable prefixes. Hosts that omit the
  spec retain the existing default vocabulary and legacy manifest support.
- Validate custom specs before writing generated files and document the
  supported metadata and CSS parser constraints.

### Bug Fixes

- Generate components without a demo-local class-name helper dependency and
  import story types from the public `@takazudo/zudo-sg/stories` entry point.
  Flat and nested scaffolds now typecheck and build in a fresh starter.
- Allocate deterministic, unique registry import bindings for sibling stories,
  multiple roots, sanitized names, and names reserved by generated code.
- Keep the starter's token adapter compatible with legacy five-array manifests
  while accepting optional host-group metadata.

## [0.3.1] - 2026-09-21

The preview token panel is now reachable from the doc header, not just from the
workbench button and the `/tokens` dashboard. The engine injects that trigger
itself, so adopting hosts get it without wiring anything.

### Features

- `withZudoSg()` appends a preview-token-panel trigger to the doc header's right
  side, revealed only on engine routes. Gated by the new `headerTokenTrigger`
  option, which defaults to `true`.
- Export `HEADER_TOKEN_TRIGGER_ITEM` so a host that renders its own zudo-doc
  header can list the trigger alongside its own items.
- Emit a `data-sg-engine-route` marker from `bodyEnd` on every chrome-rendered
  engine route, and on the preview iframe document's own `html` tag, so client
  code can detect "this page can use the preview token panel" after each
  navigation.
- `ZdtpApplyProxyOptions` now accepts `tabsModule` on its own: `routingFile` and
  `writeRoot` became optional together, so a host can wire the panel's tabs
  without opting into the dev-only Apply endpoint. Supplying exactly one of the
  pair still fails at both the type level and at runtime.

## [0.3.0] - 2026-09-21

The catalog chrome no longer borrows a host's bare `--color-*` tokens. It now
reads its own `--sg-*` namespace, so the code panel, workbench toolbar, and
segmented controls render correctly no matter where a host imports its
component theme relative to `@takazudo/zudo-doc/theme.css`.

### Breaking Changes

- Chrome colors are read from `--sg-*`, not from bare `--color-*` theme keys.
  A host that recolored the chrome by defining `--color-border`,
  `--color-surface-2`, `--color-focus`, `--color-border-strong`, or
  `--color-on-accent` must now override the matching `--sg-*` custom property
  instead — for example `:root { --sg-border: oklch(0.86 0.006 65); }`. Hosts
  that never themed the chrome need no change.

### Features

- The engine declares eleven raw-tier chrome roles — `--sg-bg`, `--sg-fg`,
  `--sg-surface`, `--sg-surface-2`, `--sg-border`, `--sg-border-strong`,
  `--sg-muted`, `--sg-accent`, `--sg-on-accent`, `--sg-focus`, and
  `--sg-success` — each derived from zudo-doc's scheme-aware `--zd-*` tier with
  a literal fallback. They are declared at zero specificity, so a host's plain
  `:root` override wins in any import order.
- A new `check:chrome-tokens` lint fails the build when engine chrome code
  reintroduces a bare color utility, and the package safelist check now asserts
  that real candidates were extracted rather than passing on an empty set.

### Bug Fixes

- The chrome no longer half-renders when a host imports its own component color
  tokens before `@takazudo/zudo-doc/theme.css`. That file's `--color-*: initial`
  wipes every `--color-*` theme key declared before it, which previously erased
  the borders and surfaces the chrome depended on with no build-time or runtime
  signal.
- The code panel divider, workbench toolbar and toggle fills, and the tile-size
  segmented control keep a visible border and a filled surface in both light and
  dark schemes.

## [0.2.2] - 2026-09-20

Minimal hosts now expose the engine's routes in their header without requiring
additional navigation configuration.

### Bug Fixes

- `withZudoSg` fills an empty host header with Components and Design Tokens
  links and a search control. Existing non-empty navigation remains unchanged,
  and `chromeDefaults: false` preserves an intentionally empty header.
- Default engine links honor custom route paths and deployment bases while
  remaining global on translated and versioned documentation pages.

## [0.2.1] - 2026-09-20

This release removes host-specific assumptions from generated registries and
token manifests, while making first-time registry generation self-starting.

### Bug Fixes

- Generated registries now import the engine-owned `StoryModule` type instead
  of depending on the repository's demo UI package.
- Token manifests preserve each CSS input's configured import specifier, so
  generated output remains valid when a host uses relative or package paths.
- `gen-registry` now creates a missing or whitespace-only output file and its
  parent directories. Existing non-empty files without generated markers are
  still protected from overwrite.

### Other Changes

- Raised the engine peer floors to `@takazudo/zfb ^2.20.0` and
  `@takazudo/zudo-doc ^5.26.2`.
- Expanded foreign-host and initializer verification around generated output.

## [0.2.0] - 2026-09-20

A requirements release. The engine's code is unchanged, but its published peer
floors move up, so a host on an older toolchain must upgrade its peers before
installing this version. That is why it is a minor bump rather than a patch.

### Breaking Changes

- **Raised peer floors.** `@takazudo/zfb` is now `^2.19.0` (was `^2.18.0`),
  `@takazudo/zudo-doc` is now `^5.26.0` (was `^5.25.0`), and `preact` is now
  `^10.29.8` (was `^10.29.1`). The zfb floor follows `@takazudo/zudo-doc`
  5.26.0's own requirement. Upgrade these three in the host before moving to
  0.2.0; hosts that stay on the older peers should remain on 0.1.x.

### Other Changes

- Bumped the `postcss` dependency to `^8.5.28`.
- The README now documents upstream provenance, the current peer requirements,
  and scaffolding a new host with the `create-zudo-sg` initializer.

## [0.1.2] - 2026-09-19

A toolchain-only release. The engine is built and verified against
`@takazudo/zfb` 2.19.0, but its published requirements are unchanged, so
upgrading from 0.1.1 needs no action from adopters.

### Other Changes

- Moved the development toolchain to the `@takazudo/zfb` 2.19.0 family
  (`zfb`, `zfb-runtime`, `zfb-md-wasm`). The release adds an opt-in build
  debugging flag and an internal dependency bump; it changes no API the engine
  consumes.
- **The `@takazudo/zfb` peer floor stays `^2.18.0`.** It was raised to
  `^2.18.0` only because `@takazudo/zudo-doc` 5.25.0's own floor forced it, and
  that floor has not moved. Raising it again for a release the engine does not
  depend on would bind adopters to a newer zfb for no benefit, so hosts on zfb
  2.18.x remain supported.
- Verified by the foreign-install check, which installs the package outside the
  workspace under strict peer resolution with no peer auto-install, and by the
  seedless dev-server regression guard for injected-route island and CSS
  discovery, both run against zfb 2.19.0.

## [0.1.1] - 2026-09-17

Updates the styleguide engine to use zudo-doc's native sidebar integration
and zfb's package-route island discovery.

### Changed

- Raised the `@takazudo/zfb` peer floor to `^2.18.0` and the
  `@takazudo/zudo-doc` peer floor to `^5.25.0` (matching exact
  `devDependencies` pins). This is forced, not elective: zudo-doc 5.25.0
  raised its own `@takazudo/zfb` peer floor to `^2.18.0`, so the engine's
  floor must follow to keep resolving against it.
- Pass the component navigation tree through zudo-doc's native `sidebarNodes`
  header prop, removing the need for a host-bound Header workaround.
- Document that zfb 2.18.0 discovers engine islands from injected routes during
  development. The `@takazudo/zudo-sg/islands` entry point remains available
  for API compatibility, but hosts no longer need it as a dev-hydration seed.

## [0.1.0] - 2026-09-15

Initial release of `@takazudo/zudo-sg`, the installable styleguide engine
package.

### Features

- Package-owned catalog routes — `/components`, `/components/[slug]`,
  `/components/preview`, `/tokens` — injected into a host's zfb build via
  `@takazudo/zudo-sg/plugins/routes`, mirroring `@takazudo/zudo-doc`'s
  route-injection seam.
- `zudo-sg` CLI: `gen-registry [--check]`, `new-component <name> --category <c>
  [--nested] [--skip-barrel]`, `gen-token-manifest [--check]`, all driven by a
  host `zudo-sg.config.mjs`.
- Story-authoring contract (`@takazudo/zudo-sg/stories`): `StoryMeta`,
  `Story`, `StoryControl`, `StoryModule`, `defineStory`. Story
  categories are open, host-ordered data, not a closed type.
- Standalone preview stylesheet compiler (`@takazudo/zudo-sg/plugins/preview-css`)
  that compiles the host's token CSS with `@tailwindcss/node` and rescopes it
  under `:root[data-sg-preview-doc]` so it coexists with the host's own global
  stylesheet.
- Generated safelist and chrome styles (`@takazudo/zudo-sg/safelist.css`,
  `@takazudo/zudo-sg/styles.css`) so package-owned catalog UI ships its own
  Tailwind utilities without depending on the host's content scan.
- Token dashboards and the preview design-token panel, driven by a
  `gen-token-manifest`-produced manifest.
- Framework scope: Preact/zfb hosts only for this release.
- Release toolchain: `@takazudo/zfb` 2.17.0 with `@takazudo/zudo-doc` 5.24.0.
  The injected `/tokens` route makes `@takazudo/zdtp ^0.8.0` a required peer.
