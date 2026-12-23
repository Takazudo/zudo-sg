# Dependency audit register

## ZFB 10.1.0, zudo-doc 19.2.0, zdtp 0.11.5, and glob advisories — 2026-12-23

The workspace, engine, docs, `apps/demo`, external fixtures, and generated
starter move the ZFB family from 10.0.1 to 10.1.0, `@takazudo/zudo-doc` /
history-server from 19.1.1 to 19.2.0, and `@takazudo/zdtp` from 0.11.3 to
0.11.5. The engine peer floors follow the installed versions: zfb `^10.1.0`,
zudo-doc `^19.2.0`, and zdtp `^0.11.5`. zudo-doc 19.2.0 requires the ZFB
family at `^10.1.0`. ZFB 10.1.0 accepts the HTML `enterkeyhint` attribute in
zudo-react and lets `zfb build` find a runtime hoisted by an npm workspace.
zdtp 0.11.5 bundles that zudo-react and has no API change. zudo-doc 19.2.0 adds
labels for breadcrumbs, admonitions and shell controls, and keeps the fixed
sidebar and table-of-contents handles above the footer; no host override
needed a change. The unpublished
`@takazudo/zudo-sg-react` and `@takazudo/zudo-sg-vite` adapters raise their
engine peer floor to `^0.16.4`.

Third-party updates in the same change: `html-validate` 11.29.0 → 11.30.0,
`msw` 3.0.12 → 3.0.13 (worker regenerated, checksum unchanged), transitive
`hono` 4.13.23 → 4.13.27, `cf` 1.2.0 → 1.3.0 in `tools/deploy`, official
`vite` 8.4.4 → 8.4.5 in the independent fixtures and starter, and `astro`
7.5.2 → 7.5.3 with `@astrojs/react` 7.1.10 → 7.1.11 in the Astro fixture.
pnpm stays 12.29.0 from `mise.toml`.

The four glob/minimatch advisories tracked in #1174 are resolved.
`@takazudo/mdx-formatter` 1.3.4 depends on `glob@^14.0.9`.
`@takazudo/zudo-design-token-lint` 2.2.0 still declares `glob@^13`, so a
scoped root override moves only that edge to `^14.0.9`; `pnpm lint:tokens`
scans the same files with the same result. Remove the override when a
design-token-lint release depends on `glob >=14.0.6`. With `hono` 4.13.27
(GHSA-fchq-xxfc-3c5m), `pnpm audit` is clean for the root workspace and
`tools/deploy`.

The Astro fixture still resolves `svgo@4.1.0`, tracked in #1188. Besides the
three `css-what` advisories, `css-select@6` now also brings advisories for
`domutils <4.1.0`. Latest `svgo` is still 4.1.0 and pins `css-select@^6` and
`css-what@^7`, so a fix would force two majors under it. It stays open for an
upstream release.

## TypeScript 7.1.2, DOMPurify 3.5.2, and adapter peer floors — 2026-12-21

The shared workspace and `fixtures/react-descriptor-host` move the native
compiler alias from TypeScript 7.0.2 to 7.1.2 (`@typescript/native`:
`npm:typescript@^7.1.2`, exact `7.1.2` in the React fixture). The
`typescript` import stays `@typescript/typescript6@^6.0.2` / exact `6.0.2`.
`pnpm check` typechecks and builds with `tsc` 7.1.2. Engine-host,
descriptor-host, and the generated starter stay on TypeScript `^5.9.0`.
`@takazudo/zudo-sg-react` and `@takazudo/zudo-sg-vite` raise their
`@takazudo/zudo-sg` peer floor from `^0.16.2` to `^0.16.3`. demo-ui's
`dompurify` range and the React descriptor fixture pin / Monaco override
move to 3.5.2 (published 2026-12-20T12:00:50Z). The Astro fixture
`minimumReleaseAgeExclude` entry for the packed engine moves to
`@takazudo/zudo-sg@0.16.3`.

First-party `@takazudo/*` registry pins were already current: ZFB 10.0.1,
zudo-doc 19.1.1, zdtp 0.11.3, mdx-formatter 1.3.2, design-token-lint 2.2.0.
`@takazudo/mdx-formatter --check` passed on 186 `.md`/`.mdx` files.
The workspace catalog stays `vite-plus` 1.11.1, `vite` alias
`@voidzero-dev/vite-plus-core@8.4.4001`, and `vitest` 5.1.2. Independent
fixtures keep official `vite` 8.4.4. `html-validate` 11.30.0,
`msw` 3.0.13, and official `vite` 8.4.5 remain inside pnpm's one-day
`minimumReleaseAge` window. pnpm stays 12.29.0 from `mise.toml`.

`pnpm audit` on the root workspace still reports the four moderate
glob/minimatch advisories tracked in #1174. The Astro fixture
`svgo@4.1.0` → `css-what@7.0.0` advisories remain tracked in #1188;
latest `svgo` is still 4.1.0 and still depends on `css-what@^7.0.0`.

## ZFB 10.0.1, zudo-doc 19.1.1, and Dependabot patches — 2026-12-21

The workspace, engine, docs, `apps/demo`, external fixtures, and generated
starter move the ZFB family from 10.0.0 to 10.0.1
(`@takazudo/zfb@10.0.1` gitHead
`c7e16103064266eb0efacfed7afc2e69b9b8ef4b`, verified) and
`@takazudo/zudo-doc` / history-server from 19.0.1 to 19.1.1
(`create-zudo-doc@19.1.1` gitHead
`b0f0fb050e16a83dac27368819f80029cb735ed2`, verified). zdtp stays 0.11.3.
The engine peer floors follow the installed versions: zfb `^10.0.1` and
zudo-doc `^19.1.1`. zudo-doc 19.1.1 requires the ZFB family at `^10.0.1`.
The published ZFB 10.0.1 tarballs change package versions, native-carrier
pins, and the four md-wasm digests; `zfb` and `zfb-runtime` JavaScript is
otherwise unchanged. zudo-doc 19.1.0 adds opt-in HTML preview
`loading="manual"`; the default stays eager. history-server 19.1.1 has no
package-specific runtime change. `tsconfig.base.json` is unchanged.
`create-zudo-doc` 19.1.1 `templates/` is byte-identical to 19.0.1.

Safe Dependabot updates incorporated in the same change: `vite-plus`
1.10.0 → 1.11.1 (Dependabot asked for 1.11.0; 1.11.1 is the current
patch and pins `@voidzero-dev/vite-plus-core@8.4.4001`), `@playwright/test`
1.65.2 → 1.66.1, `postcss` 8.5.34 → 8.5.35, `@types/node` 26.6.11 →
26.6.12 in the React and Astro fixtures, and `cf` 1.0.0 → 1.2.0 in
`tools/deploy`. The workspace catalog `vite` alias moves from
`vite-plus-core@8.4.2000` to `8.4.4001` so it matches the Vite+ 1.11.1
dependency. Independent fixtures move official `vite` 8.4.2 → 8.4.4 and
the Astro website fixture moves `astro` 7.5.1 → 7.5.2. `msw` moves
3.0.11 → 3.0.12, and `public/mockServiceWorker.js` is regenerated for
3.0.12 (checksum unchanged at `b71e2968b7bc7cd2b2b2da03bf1126f1`). Exact
`minimumReleaseAgeExclude` entries move with those pins. `html-validate`
11.30.0 and `dompurify` 3.5.2 stay out because they were published inside
the one-day release-age window.
TypeScript stays on the documented 7.0.2 / 6.0.2 alias arrangement.
pnpm stays 12.29.0 from `mise.toml`.

`pnpm audit` on the root workspace still reports the four moderate
glob/minimatch advisories already tracked in #1174
(`@takazudo/mdx-formatter` and `@takazudo/zudo-design-token-lint` pin
`glob@13`). `tools/deploy`, engine-host, descriptor-host, and the React
descriptor fixture are clean. The Astro website fixture, now on Astro
7.5.2, still resolves `svgo@4.1.0` → `css-what@7.0.0` (GHSA-4x64-245j-54h4,
GHSA-2xp8-p559-r942, GHSA-9j36-46c5-8qff). Latest `svgo` remains 4.1.0
and still depends on `css-what@^7.0.0`; the patched line is `css-what`
8.1.0, so this is left for an upstream Astro/SVGO bump rather than a
forced override.

## zudo-doc 19.0.1 — 2026-12-20

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` from 19.0.0 to
the 19.0.1 patch. The engine's zudo-doc peer floor follows to `^19.0.1` (the
peer-floor gate keeps it equal to the root pin); zdtp stays `^0.11.3` and ZFB
stays 10.0.0. zudo-doc 19.0.1 changes only `dist/wind.json`,
`dist/compiled.css`, `package.json` and `CHANGELOG.md`: the Wind manifest no
longer lists the false `container` candidate (zudolab/zudo-doc#4968), so hosts
stop receiving Wind's unlayered `.container` width rules. No host here
reserved `container` through `wind.authoredClasses`. history-server 19.0.1
has no package-specific change. `tsconfig.base.json` is unchanged, so the
snapshot comments stay at 19.0.0. The Astro fixture and the starter's exact
release-age entries move to `@takazudo/zudo-doc@19.0.1`.

## zudo-doc 19.0.0 and zdtp 0.11.3 — 2026-12-19

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` from 17.1.1 to
19.0.0 and `@takazudo/zdtp` from 0.11.2 to 0.11.3. The engine peer floors
follow: zudo-doc `^19.0.0` and zdtp `^0.11.3`. ZFB stays 10.0.0. The PR1
scratch `:peer` overrides in the README and Astro install proofs are removed
because zdtp 0.11.3 declares `@takazudo/zfb: ^9.0.1 || ^10.0.0` and zudo-doc
19.0.0 declares the ZFB family at `^10.0.0`.

zudo-doc 18.0.0 changed the automatic logo and favicon glyphs to Zudo Icons
and added opt-in `categoryIcons.headerNav`. This host and `doc/` pin a real
logo SVG, so the automatic mark does not change here. Fixtures that set
`favicon: "auto"` pick up the new automatic favicon. zudo-doc 19.0.0 raises
the ZFB peers to `^10.0.0` and the history-server peer to `^19.0.0`.
history-server 19.0.0 changes only `package.json` and `CHANGELOG.md`.
`tsconfig.base.json` is byte-identical to 17.1.1, so only the snapshot
comments move to 19.0.0. The published `create-zudo-doc` 17.1.1 → 19.0.0
`templates/` tree is byte-identical; scaffold pins move to zudo-doc
`^19.0.0`, history-server `^19.0.0`, ZFB 10.0.0, and zdtp 0.11.3.
`create-zudo-doc@19.0.0` gitHead
`2952bda5b12c5fff50c8075ec0b17a2e702392cd` is verified on zudolab/zudo-doc.
zdtp 0.11.3 publishes no gitHead.

The Astro fixture and the starter's exact release-age entries move to
`@takazudo/zdtp@0.11.3` and `@takazudo/zudo-doc@19.0.0` because those
versions were published on 2026-12-19. Safe Dependabot patches incorporated
in the same change: `tsx` 4.23.16, `lefthook` 2.3.3, `msw` 3.0.11,
`jsdom` 31.3.0, and `@types/react` 19.3.4. The committed
`public/mockServiceWorker.js` is regenerated for 3.0.11
(`b71e2968b7bc7cd2b2b2da03bf1126f1`).

## ZFB 10.0.0, mise, and package audit — 2026-12-19

The workspace, engine, docs, `apps/demo`, external fixtures, and generated
starter move the ZFB family (`@takazudo/zfb`, `zfb-runtime`, `zfb-md-wasm`)
from 9.2.0 to 10.0.0 (`@takazudo/zfb@10.0.0` gitHead
`8cc115a00a8d68d8f900dd4fded428ef1ed36cf8`, verified on
Takazudo/zudo-front-builder). `@takazudo/zudo-doc` stays 17.1.1 and
`@takazudo/zdtp` stays 0.11.2 pending the zfb 10 peer releases. Those two
packages still declare ZFB 9 peers, so the strict-peer README and Astro
install proofs widen the ZFB peer ranges in their scratch workspaces only.
The engine peer floors follow the installed versions: zfb `^10.0.0` (engine,
`@takazudo/zudo-sg-vite`, demo-ui). `@takazudo/zudo-icons` moves 0.1.0 →
0.1.1 and `@takazudo/mdx-formatter` moves 1.3.1 → 1.3.2. Toolchain pins stay
Node.js 26.15.0 and pnpm 12.29.0, now declared in `mise.toml`. CI installs
those tools with `jdx/mise-action` instead of `actions/setup-node` plus
`pnpm/action-setup` and Corepack.

ZFB 10.0.0 writes static output under decoded UTF-8 paths. This repository's
page and content filenames are ASCII, so the current `dist/` layout does not
change. `zfb-runtime@10.0.0` peers `@takazudo/zfb` at exactly 10.0.0.
`zfb-adapter-cloudflare` 10.0.0 has no package-specific changes; this repo
does not depend on that adapter.

`pnpm audit` safe fixes: `html-validate` `^11.28.0` → `^11.29.0` and
transitive `semver` 7.8.4 / 7.8.5 → 7.8.6 (GHSA-rfgr-cjwv-66j6) in the root
workspace and `tools/deploy`. Remaining moderate `glob` / `minimatch`
findings come from `@takazudo/mdx-formatter` and
`@takazudo/zudo-design-token-lint` pinning `glob` 13; the patched `glob` is
14.0.6, a major those packages do not yet declare.

Exact `minimumReleaseAgeExclude` entries for the 9.2.0 platform packages
move to 10.0.0. The root also records `@takazudo/zudo-icons@0.1.1` because
that patch was published on 2026-12-19.

## zudo-doc 17.1.1 — 2026-12-19

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` move from
17.1.0 to 17.1.1 in the workspace, engine, docs, fixtures and generated
starter; the engine peer floor follows to `^17.1.1`. The ZFB family stays
9.2.0 and zdtp 0.11.2. 17.1.1 fixes the zudo-doc 17.1.0 declaration defect
this adoption found in the packed Astro fixture (`tsc6`, `skipLibCheck:
false`): `dist/category-icons/index.d.ts` failed with `TS2307: Cannot find
module '@takazudo/zudo-icons/validate'` because TypeScript resolved it from
the consumer's pnpm symlink path (zudolab/zudo-doc#4934). The declarations
now carry a generated copy of the icon types, and runtime validation still
uses `@takazudo/zudo-icons` 0.1.0. 17.1.1 also stops `virtual-modules.d.ts`
from requiring the optional zdtp peer (zudolab/zudo-doc#4938) and reloads
media elements left without a source after a client-router swap
(zudolab/zudo-doc#4933). history-server 17.1.1 changes only `package.json`
and `CHANGELOG.md`. `tsconfig.base.json` and `dist/compiled.css` are
unchanged. The Astro fixture and the starter's exact release-age entries
move to `@takazudo/zudo-doc@17.1.1` (published 2026-12-19). All three
packages publish npm provenance; `create-zudo-doc@17.1.1` gitHead
`4faababe8e1e042b811454ea79cfddc08635a194`.

## zudo-doc 17.1.0 and ZFB 9.2.0 — 2026-12-18

The workspace, engine, docs, `apps/demo`, external fixtures, and generated
starter move `@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to
17.1.0 and the ZFB family (`@takazudo/zfb`, `zfb-runtime`, `zfb-md-wasm`) to
9.2.0. `@takazudo/zdtp` stays 0.11.2. Toolchain pins stay Node.js 26.15.0 and
pnpm 12.29.0. The engine peer floors follow the installed versions: zfb
`^9.2.0` (engine, `@takazudo/zudo-sg-vite`, demo-ui) and zudo-doc `^17.1.0`.
The generated starter's `@takazudo/zudo-sg` range stays `^0.16.0`; the
published 0.16.0 engine peers (`^9.1.0`, `^17.0.2`) already accept these
versions, so the starter installs before the next engine release.

zudo-doc 17.1.0 is a feature release. It adds the opt-in `categoryIcons`
setting, the `@takazudo/zudo-doc/category-icons` export, and a runtime
dependency on `@takazudo/zudo-icons` 0.1.0 (MIT, npm provenance, published
2026-12-17). The default is `false`; this repo sets no `categoryIcons`, so
the docs chrome keeps its chevrons and emits no category artwork. ZFB peers
move to `^9.2.0`, the optional MCP SDK peer to exactly 1.32.3 (this repo does
not install it), and the history-server peer stays `^17.0.0`.
`dist/compiled.css` and `tsconfig.base.json` are byte-identical to 17.0.2,
and `dist/wind.json` is unchanged. history-server 17.1.0 changes only
`package.json` and `CHANGELOG.md`.

ZFB 9.2.0 is a bug-fix release: `zfb dev` serves `public/` directory
indexes, public HTML and top-level error pages at their output paths; the
build base-prefixes resource URLs, keeps inline whitespace when minifying,
and derives heading slugs from rendered heading text; `zfb-runtime` fixes
client-router history and empty-fragment navigation and activates link
prefetch from the ClientRouter shim. `zfb-runtime@9.2.0` peers `@takazudo/zfb`
at exactly 9.2.0. The non-root `base` installs (`verify:styleguide-install`,
the descriptor hosts) exercise the base-prefix change.

The demo-ui Wind explain fixture was regenerated by
`packages/demo-ui/scripts/refresh-authored-class-coverage.ts`: compiler 9.2.0
and a new wind config hash. All 343 candidates and their explanations are
unchanged.

`create-zudo-doc` 17.1.0 changes `dist/scaffold.js`, `dist/scaffold.d.ts`,
`package.json`, and `CHANGELOG.md`. Scaffold pins move to ZFB 9.2.0,
zudo-doc and history-server `^17.1.0`, MCP SDK 1.32.3, and `cf` 1.2.0.
`templates/` is absent from the tarball diff, so the skill forks and the
setup script are not rewritten.

Release age: root `minimumReleaseAgeExclude` entries for zudo-doc,
history-server and the ZFB packages stay name-only; the root
`@takazudo/zfb-slugify` exact entry moves to 9.2.0. The fixtures' exact
native-carrier entries, the Astro fixture's exact ZFB and
`@takazudo/zudo-doc@17.1.0` entries, and the regenerated starter move to
the new versions. zudo-doc 17.1.0 was published 2026-12-18 and ZFB 9.2.0 on
2026-12-17, inside the one-day window. `@takazudo/zudo-icons@0.1.0` is older
than one day and needs no exclusion. Every ZFB 9.2.0 package publishes npm
provenance except `@takazudo/zfb-darwin-arm64` and `@takazudo/zfb-darwin-x64`,
which still publish none, as at 9.1.0; there is still no
`trustPolicyExclude` entry for them and `pnpm install` reports
"Lockfile passes supply-chain policies".

Provenance: `create-zudo-doc@17.1.0` gitHead
`3730b6eac423eb16641bf09b427d79ce27d58bc9` (zudolab/zudo-doc release
commit). `@takazudo/zfb@9.2.0` gitHead
`15bc27c54522bb0cdec845fda78b142d431a643b`. `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` publish no gitHead. All three zudo-doc
packages publish npm provenance.

## Code panel editor stack — `@takazudo/zudo-editor` 0.1.5 — 2026-12-16

`@takazudo/zudo-sg` stops depending on CodeMirror and Lezer. The code panel
mounts `@takazudo/zudo-editor/code` (`createCodeEditor`, default
`sgCodeTheme`). `@takazudo/zudo-editor@^0.1.5` is the engine dependency.
`@codemirror/lang-javascript`, `@codemirror/lang-css`, and `@lezer/highlight`
stay dependencies of zudo-editor, not of this repo.

The five packages zudo-editor requires as peers are now required peers of
the engine, at zudo-editor's ranges (not the old engine floors):

| Peer | Range | Resolved in this lock |
| --- | --- | --- |
| `@codemirror/commands` | `^6.10.4` | 6.11.2 |
| `@codemirror/lang-markdown` | `^6.5.0` | 6.5.3 |
| `@codemirror/language` | `^6.12.4` | 6.13.1 |
| `@codemirror/state` | `^6.7.1` | 6.7.6 |
| `@codemirror/view` | `^6.43.8` | 6.44.3 |

`@codemirror/view` is `^6.43.8` on purpose. The previous dependency floor
`^6.44.2` plus the workspace override `6.44.3` is removed, so a host can pin
the 6.43.15 line and still share one `EditorView` with the code panel.
Root, engine `devDependencies`, the dogfood fixtures, and the generated
starter declare the same five ranges. `@takazudo/zudo-editor` is on
`minimumReleaseAgeExclude` (name only) in the root and those fixtures.
The engine version stays `0.15.2`; `release.mjs prepare` writes the
changelog page. Recommended release is `0.16.0`.

## zudo-doc 17.0.2 and zdtp 0.11.2 — 2026-12-16

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 17.0.2 and
`@takazudo/zdtp` to 0.11.2. The ZFB family stays 9.1.0. Toolchain pins stay
Node.js 26.15.0 and pnpm 12.29.0. The engine peer floors follow the installed
versions: zudo-doc `^17.0.2`, zdtp `^0.11.2`. The generated starter's
`@takazudo/zudo-sg` range stays `^0.15.1` until the engine release that
follows this pin.

17.0.2 is a patch. The published `@takazudo/zudo-doc` tarball changes
`package.json` (version, `engines.node` `>=26.15.0`, ZFB peers `^9.1.0`,
history-server devDependency 17.0.2), `CHANGELOG.md`, `dist/compiled.css`,
and `dist/wind.json`. The CSS and wind manifest pick up ZFB 9.1.0's
`--zw-elevation` ring composition and a `container` utility. No export,
subpath, or host call site moves. The optional zdtp peer stays `^0.11.0`,
which accepts 0.11.2. The history-server peer stays `^17.0.0`.
`tsconfig.base.json` is absent from the 17.0.1 → 17.0.2 tarball diff, so
only the snapshot comments move to 17.0.2.

history-server 17.0.2 changes `package.json` and `CHANGELOG.md` only.
`engines.node` is `>=26.15.0`. There are no package-specific API changes.

zdtp 0.11.2 publishes no gitHead. Its changelog records a doc-host pin and
the zfb family pin to 9.1.0. The optional `@takazudo/zfb` peer stays
`^9.0.1`. The published `package.json` otherwise moves the version and the
zfb devDependency. The tarball replaces hashed `dist` chunks. No host call
site changes.

`create-zudo-doc` 17.0.2 changes `dist/scaffold.js`, `dist/scaffold.d.ts`,
`package.json`, and `CHANGELOG.md`. Scaffold pins move to ZFB 9.1.0, zdtp
0.11.2, and zudo-doc `^17.0.2`, and generated docs state Node.js 26.15.0.
`templates/` is absent from the 17.0.1 → 17.0.2 tarball diff, so the skill
forks and the setup script are not rewritten.

Root `minimumReleaseAgeExclude` entries for zdtp, zudo-doc, and
history-server stay name-only. The Astro fixture's exact entries move to
`@takazudo/zdtp@0.11.2` and `@takazudo/zudo-doc@17.0.2`. The starter template
is regenerated with `pnpm sync:create-template`, which writes the same exact
exclusions from the engine-host pins. All four packages publish npm
provenance. They were published on 2026-12-16, inside a one-day
`minimumReleaseAge` window, so the exact starter and Astro exclusions stay.

Provenance: `create-zudo-doc@17.0.2` gitHead
`a005fa70308a6393b8d6d7c6091d0e2a368c8726` (zudolab/zudo-doc, verified).
`@takazudo/zudo-doc`, `@takazudo/zudo-doc-history-server`, and
`@takazudo/zdtp@0.11.2` publish no gitHead.

## ZFB 9.1.0, Node.js 26.15.0, and pnpm 12.29.0 — 2026-12-16

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family to 9.1.0. Toolchain pins move to Node.js 26.15.0 and
pnpm 12.29.0. Engines that were `>=26.13.1 <27` are now `>=26.15.0 <27`.
`doc/` keeps an open floor, now `>=26.15.0`. `tools/deploy` keeps the
Wrangler minimum `>=22.12.0` and pins the same pnpm. CI installs Node
26.15.0 exactly. `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` stay on 17.0.1. `@takazudo/zdtp` stays
on 0.11.1. npm `latest` for both is unchanged, so this lockfile does not
adopt a newer zudo-doc or zdtp. The generated starter's `@takazudo/zudo-sg`
range stays `^0.15.1` until the engine release that follows this pin. The
engine zfb peer follows the installed version: `^9.1.0`. zudo-doc stays
`^17.0.1` and zdtp stays `^0.11.1`. demo-ui and `@takazudo/zudo-sg-vite`
use zfb peer `^9.1.0`.

`zfb-runtime` 9.1.0 peers `@takazudo/zfb` at the exact version `9.1.0`.
The published zfb tarball changes `package.json` (version, `gitHead`,
`zfb-slugify`, and the optional native pins) and adds optional `WindConfig`
theme fields `animations`, `blurs`, `dropShadows`, and `keyframes` in
`dist/config.d.ts`. No export, bin, or peer field moves. The zfb-runtime
tarball changes `package.json` only (version, exact peer, devDependency,
`gitHead`). zudo-doc 17.0.1's ZFB peers are `^9.0.3`, which accept 9.1.0.
Its optional zdtp peer stays `^0.11.0`. zdtp 0.11.1 keeps its optional
`@takazudo/zfb` peer at `^9.0.1`. zudo-doc 17.0.1 still requires Node.js
`>=26.13.1`; this repo's hosts pin the newer toolchain.

9.1.0's package-specific changes are zudo-wind: language revision 15,
additional utilities, diagnostics ZW017 and ZW018, and rejection of
conflicting defaults. No host config rename is required. If a build errors
on conflicting wind defaults, fix the config. The v9.1.0 release notes
record no package-specific changes for `zfb-runtime`, `zfb-md-wasm`,
`zfb-adapter-cloudflare`, or `zfb-slugify`. The md-wasm tarball still
replaces the four shipped wasm binaries and `dist/shipped-artifacts.json`
(a rebuild on the same release commit); its `package.json` moves the
version and `gitHead` only. The adapter tarball's README documents passing
`dist/` between CI jobs, including `dist/.zfb-cloudflare-modules.json`.
No workspace project depends on that adapter. `zfb-slugify`'s tarball
changes `package.json` only. The root, `doc/`, and `apps/demo` stay
assets-only Workers.

Exact `minimumReleaseAgeExclude` entries for the 9.0.3 platform packages
and `@takazudo/zfb-slugify@9.0.3` move to 9.1.0. Root name-only excludes
for the Darwin carriers stay name-only. `@takazudo/zfb-darwin-arm64@9.1.0`
and `@takazudo/zfb-darwin-x64@9.1.0` still publish no npm provenance
attestation, so those exact exclusions are moved rather than dropped.
There is no `trustPolicyExclude` entry for them. `@takazudo/zfb@9.1.0`,
`@takazudo/zfb-linux-x64-gnu@9.1.0`, and `@takazudo/zfb-slugify@9.1.0`
publish attestations, and 9.1.0 was published 2026-12-15T17:12:28Z, so
their exact exclusions are moved rather than dropped while the release is
inside a one-day `minimumReleaseAge` window. pnpm 12.29.0 was published
2026-12-10 and needs no release-age exclusion. The starter template is
regenerated with `pnpm sync:create-template`.

The demo-ui Wind explain fixture records compiler 9.1.0 and the matching
config hash after `packages/demo-ui/scripts/refresh-authored-class-coverage.ts`.
The 343 candidates are unchanged. Explanations move to language revision 15.
Catalog ranks shift because the utility catalog grew. Three arbitrary
`shadow-*` utilities also set `--zw-elevation` and compose `box-shadow`
from the new ring layers. Outcomes stay `resolved_utility`. No class was
suppressed and no conflicting-default diagnostic fired.

Provenance: tag `v9.1.0` (`gitHead`
`6d2f15d6fb03649d429e295177cbaeec549b7753`, verified on
Takazudo/zudo-front-builder).

## zudo-doc 17.0.1 and zdtp 0.11.1 — 2026-12-14

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 17.0.1 and
`@takazudo/zdtp` to 0.11.1. zfb stays 9.0.3 (`^9.0.3`). The engine peer floors
follow the installed versions: zudo-doc `^17.0.1`, zdtp `^0.11.1`. The
generated starter's `@takazudo/zudo-sg` range stays `^0.15.0` until the engine
release that follows this pin.

17.0.1 is a patch. `zudo-doc eject` preserves import examples in comments,
strings and JSX, and stops before copying files when `.zudo-doc.json` is
unreadable. This host does not run eject. The package adds exports
(`theme-pack-switcher`, `diff-loader-diagnostics`, `section-cue`,
`chrome/island-data`, `mdx-components/vocabulary`) and points
`./sidebar-tree-island` at `public.js`. The engine still imports
`SidebarTree` from that subpath. ZFB peers are `^9.0.3`, which match this
workspace. The optional zdtp peer stays `^0.11.0`, and the history-server
peer stays `^17.0.0`, which accepts 17.0.1. history-server 17.0.1 has no
package-specific changes.

zdtp 0.11.1 publishes no gitHead. Its changelog records the doc host's ZFB
9.0.1 / zudo-doc 17.0.0 adoption and an internal pin of the zfb family to
9.0.3. The optional `@takazudo/zfb` peer stays `^9.0.1`. The published
`package.json` otherwise moves the version. The tarball replaces hashed
`dist` chunks. No host call site changes.

`create-zudo-doc` 17.0.1 changes only `dist/scaffold.js` pins (ZFB 9.0.3,
zdtp 0.11.1, zudo-doc and history-server `^17.0.1`). `templates/` is absent
from the 17.0.0 → 17.0.1 tarball diff, so the skill forks and the setup
script are not rewritten. `tsconfig.base.json` is absent from the
`@takazudo/zudo-doc` tarball diff; snapshot comments move to 17.0.1.

Exact starter `minimumReleaseAgeExclude` entries for zdtp and zudo-doc move
to 0.11.1 and 17.0.1 when `pnpm sync:create-template` regenerates the
template. Root name-only excludes for those packages stay name-only.

Provenance: `create-zudo-doc@17.0.1` and history-server gitHead
`1add3753a4654054834f7903d51eba4978ec4630` (zudolab/zudo-doc).
`@takazudo/zudo-doc` publishes no gitHead. `@takazudo/zdtp@0.11.1` publishes
no gitHead.

## ZFB 9.0.3 — 2026-12-14

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family to 9.0.3. `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` stay on 17.0.0. `@takazudo/zdtp` stays
on 0.11.0. npm `latest` for both is unchanged, so this lockfile does not
adopt a newer zudo-doc or zdtp. The generated starter's `@takazudo/zudo-sg`
range stays `^0.15.0` until the engine release that follows this pin. The
engine zfb peer follows the installed version: `^9.0.3`. zudo-doc stays
`^17.0.0` and zdtp stays `^0.11.0`. demo-ui's zfb peer is `^9.0.3`.

`zfb-runtime` 9.0.3 peers `@takazudo/zfb` at the exact version `9.0.3`.
`zfb-md-wasm` 9.0.3 and `zfb-slugify` 9.0.3 have no package-specific
changes; their published `package.json` files move the version and
`gitHead` only. The md-wasm tarball also replaces the four shipped wasm
binaries and `dist/shipped-artifacts.json` (a rebuild of the same release
commit). zudo-doc 17.0.0's ZFB peers are `^9.0.1`, which accept 9.0.3. Its
optional zdtp peer stays `^0.11.0`. zdtp 0.11.0 keeps its optional
`@takazudo/zfb` peer at `^9.0.1`.

9.0.2 points the SSR diagnostic for a page whose first parameter is
annotated `Request` at `ctx.request`, and `getCloudflareContext()` throws
outside a Worker request. No project calls `getCloudflareContext()`. 9.0.3's
only package-specific change is in `zfb-adapter-cloudflare`: packaging
Build Output accepts a project root reached through a symlink. No workspace
project depends on that adapter. The root, `doc/` and `apps/demo` stay
assets-only Workers.

Exact `minimumReleaseAgeExclude` entries for the 9.0.1 platform packages
and `@takazudo/zfb-slugify@9.0.1` move to 9.0.3. Root name-only excludes for
the Darwin carriers stay name-only. `@takazudo/zfb-darwin-arm64@9.0.3` and
`@takazudo/zfb-darwin-x64@9.0.3` still publish no npm provenance
attestation, so those exact exclusions are moved rather than dropped. There
is no `trustPolicyExclude` entry for them. The starter template is
regenerated with `pnpm sync:create-template`.

The demo-ui Wind explain fixture records compiler 9.0.3 and the matching
provenance hash. The 343 explanations are unchanged. Provenance: zfb
tag `v9.0.3` (`gitHead` `fda56420b987fdd733ead82927811f9cff2138d9`,
Takazudo/zudo-front-builder). `@takazudo/zfb@9.0.3` and
`@takazudo/zfb-linux-x64-gnu@9.0.3` publish SLSA provenance; the Darwin
optional packages do not.

## ZFB 9.0.1, zudo-doc 17.0.0 and zdtp 0.11.0 — 2026-12-12

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family (`@takazudo/zfb`, `zfb-runtime`, `zfb-md-wasm`) to 9.0.1,
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 17.0.0, and
`@takazudo/zdtp` to 0.11.0. These are majors upstream and adopt each other:
zudo-doc 17.0.0 peers ZFB `^9.0.1`, history-server `^17.0.0` and optional
zdtp `^0.11.0`; zdtp 0.11.0 narrows its optional zfb peer to `^9.0.1`;
`zfb-runtime` 9.0.1 peers `@takazudo/zfb` at exactly `9.0.1`. The engine
peers follow the installed versions: zfb `^9.0.1`, zudo-doc `^17.0.0`, zdtp
`^0.11.0`; demo-ui's zfb peer is `^9.0.1`. Engines are unchanged
(zudo-doc and history-server `>=26.13.1`; ZFB and zdtp `>=24`). The
generated starter's `@takazudo/zudo-sg` range stays `^0.14.1` until the
engine release that follows this pin; 0.14.1's peers do not accept these
majors, so the starter is only coherent once that release moves the range.

ZFB 9.0.0's only breaking change is adapter-mode `zfb preview`: with
`@takazudo/zfb-adapter-cloudflare` it serves packaged Cloudflare Build Output
through Workerd and needs `cloudflare.config.ts` plus
`zfb-adapter-cloudflare package --mode preview`. No workspace project uses
the adapter: the root, `doc/` and `apps/demo` are assets-only Workers, so
`zfb preview` and the Playwright web servers keep serving `dist/` as before.
The root and `doc/` `cloudflare.config.ts` files are `cf` deploy configs and
are unchanged. 9.0.0 never fully reached npm; 9.0.1 adds dev-server refresh
fixes. `zfb-runtime` and `zfb-md-wasm` have no package-specific changes.

zudo-doc 17.0.0 removes the public `routes-src/*` export and files; nothing
here imports it (the engine's own `routes-src/` and zfb's `.zudo-doc/routes-src`
staging directory are unrelated). Optional peers `katex`, `diff` and zdtp now
sit behind disabled gates, and `zudoDoc()` registers a loader plugin only for
an enabled feature. The root plugin list therefore drops `katex-loader` (math
is off) and gains `zdtp-loader` (`bundleZdtp: true`, needed by the preview
token panel) and `diff-loader` (doc history Compare);
`src/config/__tests__/root-zfb-config.test.ts` records the new order. The
engine's `withZudoSg()` keeps the preset's plugins, so no engine change is
needed. `tsconfig.base.json` is absent from the 16.0.1 → 17.0.0 tarball diff;
snapshot comments move to 17.0.0. `create-zudo-doc` 17.0.0 changes only
`dist/` (the MCP preset moves to `cf` and `cloudflare.config.ts`; scaffold
pins); `templates/` is unchanged and `doc/` is not an MCP project.

Exact `minimumReleaseAgeExclude` entries for the 8.3.0 platform packages and
`@takazudo/zfb-slugify@8.3.0` move to 9.0.1, and the starter template is
regenerated with `pnpm sync:create-template`. The demo-ui Wind explain
fixture records compiler 9.0.1; the 343 explanations are unchanged.

Other refreshes: vite 8.4.2 in every manifest (supersedes Dependabot #1121's
8.4.1), `@codemirror/view` override 6.44.3, `@types/node` ^26.6.12,
html-validate ^11.28.0, jsdom ^31.2.0, lefthook ^2.3.2, and msw 3.0.10 with
`public/mockServiceWorker.js` regenerated by `msw init` (the committed worker
still said 3.0.4); the contact smoke test now asserts the regenerated
worker's 3.0.10 / `72d2d51b82f40f2ffe4e808c86c74c9a` integrity pair. `@playwright/test` 1.66.0 and pnpm 12.29.0 are left for a
browser-tier / toolchain round.

Provenance: zfb tag `v9.0.1` (`gitHead`
`59f198028f184922a5503f1f372dca933aba0b14`, Takazudo/zudo-front-builder).
zudo-doc tag `v17.0.0` (`e397929ee416c2d47fe32f7e30c77c4486f6337d`);
`create-zudo-doc@17.0.0` gitHead is release merge
`75c7aec30c0322bc3e0fefa0879ce07502212424` (#4899); `@takazudo/zudo-doc`
publishes no gitHead. zdtp tag `v0.11.0`
(`0c9dfd89473d06d3fbfc6fdad80c37581379c285`).

## zudo-doc 16.0.1 and zdtp 0.10.5 — 2026-12-09

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 16.0.1 and
`@takazudo/zdtp` to 0.10.5. zfb stays 8.3.0 (`^8.3.0`). The engine peer floors
follow the installed versions: zudo-doc `^16.0.1`, zdtp `^0.10.5`. The
generated starter's `@takazudo/zudo-sg` range stays `^0.14.0` until the engine
release that follows this pin.

16.0.1 is a patch with no breaking API and no package-specific history-server
changes. zudo-doc's ZFB peers are `^8.3.0`, which match this workspace. Its
optional zdtp peer stays `^0.10.0`, and its history-server peer stays
`^16.0.0`, which accepts 16.0.1. zdtp 0.10.5 adopts ZFB 8.3.0 inside that
package and keeps its optional `@takazudo/zfb` peer at `^8.0.0`. The published
package still accepts Node `>=24`. No host call site changes.

`create-zudo-doc` 16.0.1 changes scaffold pins and retargets a few published
docs links from `zudo-doc.takazudomodular.com` to `zudo-doc.zudolab.dev`. The
published `templates/base` tree is unchanged. The local Claude skill forks do
not contain those links, so they are not rewritten. `tsconfig.base.json` is
absent from the `@takazudo/zudo-doc` 16.0.0 → 16.0.1 tarball diff; snapshot
comments move to 16.0.1.

Provenance: zudo-doc release #4881, merge
`21523d0a66ced335e665e034d288976a04b96b91`. `create-zudo-doc@16.0.1` gitHead
is that commit. `@takazudo/zudo-doc` publishes no gitHead. zdtp 0.10.5
(tag `v0.10.5`, commit `75629ad1f52d6a30e7e079949784f6f69cc7da60`).

## ZFB 8.3.0 — 2026-12-09

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family to 8.3.0. `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` stay on 16.0.0. `@takazudo/zdtp` stays
on 0.10.4. npm `latest` for both is unchanged since the 2026-12-08 releases,
so this lockfile does not adopt a newer zudo-doc or zdtp. The generated
starter's `@takazudo/zudo-sg` range stays `^0.14.0` until the engine release
that follows this pin. The engine zfb peer follows the installed version:
`^8.3.0`. zudo-doc stays `^16.0.0` and zdtp stays `^0.10.4`.

`zfb-runtime` 8.3.0 peers `@takazudo/zfb` at the exact version `8.3.0`.
`zfb-md-wasm` 8.3.0 has no peer and no package-specific changes. zdtp 0.10.4
keeps its optional `@takazudo/zfb` peer at `^8.0.0`. zudo-doc 16.0.0's ZFB
peers are `^8.2.0`, which accept 8.3.0. Its optional zdtp peer stays
`^0.10.0`.

zfb 8.3.0 reports the prepared representation on the dev server's
content-prepare line and fixes dev-server tick/request exclusion and
failed-tick carry. Package manifests across the family change version
numbers only. Docs links in the CLI, package READMEs, and the scaffold
template move to `zfb.zudolab.dev`. No host call site changes. `zfb-runtime`,
`zfb-adapter-cloudflare`, and `create-zfb` only move those docs links.
`zfb-md-wasm` and `zfb-slugify` move because runtime's peer is exact.

Exact `minimumReleaseAgeExclude` entries for the 8.2.0 platform packages
and `@takazudo/zfb-slugify@8.2.0` move to 8.3.0. Root name-only excludes for
the Darwin carriers stay name-only. The starter template is regenerated
with `pnpm sync:create-template`.

The demo-ui Wind explain fixture records compiler 8.3.0 and the matching
provenance hash. The 343 explanations are unchanged.

Provenance: zfb tag `v8.3.0` (`gitHead`
`507aa086aba1e30591b22642d82e36bb1ecc7e90`, Takazudo/zudo-front-builder).

## zudo-doc 16.0.0 — 2026-12-08

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 16.0.0.
`create-zudo-doc` 16.0.0 is the same release. The engine zudo-doc peer floor
follows the installed version: `^16.0.0`. zfb stays `^8.2.0` and zdtp stays
`^0.10.4`.

zudo-doc 16.0.0 requires Node.js `>=26.13.1` and raises its ZFB peers to
`^8.2.0`. Its optional zdtp peer stays `^0.10.0`. history-server 16.0.0 only
moves `engines.node` to the same floor. `create-zudo-doc` 16.0.0 emits
`engines.node` `>=26.13.1`, writes pnpm settings in `pnpm-workspace.yaml`
(`allowBuilds`, `trustPolicyExclude` for `undici-types@6.21.0`, no `.npmrc`),
and pins new projects to the ZFB family 8.2.0 and, when the design token
panel is on, zdtp 0.10.4. The published `templates/` tree is byte-identical
to 15.0.3, so the host scaffold is not regenerated. `tsconfig.base.json` is
byte-identical; snapshot comments move to 16.0.0.

Tag IDs and display labels are separate (#4853). An ID must match
`^[a-z0-9]+(?:-[a-z0-9]+)*$` and is the tag-page URL segment. Colon IDs such
as `type:guide` are invalid. The `loadTagsForLocale` and `tagVocabulary`
chrome slots are removed. This host has `docTags` and `tagVocabulary` off,
an empty vocabulary, and no `tags` frontmatter, so the chrome bindings drop
those slots and the package default (no entries) is the same data. The host
replaces the package docs schema, so that schema now applies the same ID
pattern in every governance mode. The vocabulary example uses `guide`.

Provenance: tag `v16.0.0` / `zudo-doc-v16.0.0`, merge
`8c20fc06044bdac06c0bb8e6efdbbbc351c17b43`. `create-zudo-doc@16.0.0` gitHead
is that commit. `@takazudo/zudo-doc` publishes no gitHead.

## ZFB 8.2.0 and zdtp 0.10.4 — 2026-12-08

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family to 8.2.0 and `@takazudo/zdtp` to 0.10.4. `@takazudo/zudo-doc`
and `@takazudo/zudo-doc-history-server` stay on the published 15.0.3 packages.
npm `latest` for zudo-doc is still 15.0.3; the expected 16.0.0 release is not
on npm, so this lockfile does not adopt it and the engine zudo-doc peer stays
`^15.0.3`. The generated starter's `@takazudo/zudo-sg` range stays `^0.13.3`
until the engine release that follows this pin. Engine peers for the packages
that moved follow the installed versions: zfb `^8.2.0`, zdtp `^0.10.4`.

`zfb-runtime` 8.2.0 peers `@takazudo/zfb` at the exact version `8.2.0`.
`zfb-md-wasm` 8.2.0 has no peer. zdtp 0.10.4 keeps its optional
`@takazudo/zfb` peer at `^8.0.0` and still accepts Node `>=24`. zudo-doc
15.0.3's ZFB peers are `^8.1.4`, which accept 8.2.0. Its optional zdtp peer
stays `^0.10.0`.

zfb 8.1.5 reports startup progress, keeps startup telemetry across server
supervision, scopes the dist-seed source header to the HTML the dev server
serves, and suppresses the ready banner during shutdown. zfb 8.2.0 drops the
macOS read-start mtime slack that flipped readiness after boot, refreshes
yanked `pin-project-lite` and vulnerable `serde_json` inside the binary, and
points the missing Darwin binary diagnostic at the moved troubleshooting
page. `zfb-runtime`, `zfb-md-wasm`, and `zfb-slugify` have no package-specific
changes in either release; they move with the family because runtime's peer
is exact. No host call site changes.

zdtp 0.10.4's release notes are repository chores: the doc host adopts
zudo-doc 15.0.3, the zdtp repo moves to Node 26.13.1 and pnpm 12.26.0, CI
splits a manifest probe, and the package adopts ZFB 8.2.0. The published
package API is unchanged.

The demo-ui Wind explain fixture records compiler 8.2.0 and the matching
provenance hash. The 343 explanations are unchanged.

Provenance:
zfb tag `v8.2.0` (`gitHead`
`e34612eaadaa249bd390ecbc17a7632c7857042d`, Takazudo/zudo-front-builder).
zdtp tag `v0.10.4` (commit `fe799b61433ce359bb04db7e86e093dba222c86a`;
npm publishes no `gitHead`).

## Node.js 26 and pnpm 12.26.0 — 2026-12-07

The workspace, engine, docs site, demo, external fixtures, generated starter,
and deployment tools move to Node.js 26.13.1 and pnpm 12.26.0. Engines that
were `>=24 <25` are now `>=26.13.1 <27`. `doc/` keeps an open floor, now
`>=26.13.1`. `tools/deploy` keeps the Wrangler minimum `>=22.12.0` and pins
the same pnpm. CI installs Node 26.13.1 exactly.

`@types/node` moves from `^24.19.4` to `^26.6.11` (26.6.11 is the newest 26
line on npm) in the workspace packages that tracked the Node 24 types line.
The React descriptor fixture pins that same types version exactly. The
engine-host fixture, descriptor-host fixture, and generated starter keep
`@types/node` `^22.0.0` on the consumer types lane. Their `packageManager`
and, where declared, `engines.node` follow the new pins. The starter is
regenerated from `fixtures/engine-host`.

Node.js 26 does not ship Corepack. CI and the release environment install
`corepack@0.37.0` so `packageManager` still selects pnpm. zfb 8.1.4,
zudo-doc 15.0.3, and zdtp 0.10.3 accept Node `>=24`; this repository now
requires the Node 26 line for development, CI, the published engine,
`create-zudo-sg`, and generated hosts.

pnpm 12.26.0 prepends a package-manager document to both lockfiles.
Regenerating the root lockfile drops optional peers that 11.5.2 had
materialized and that this workspace does not import directly: `graphql`,
`jiti`, and html-validate's Vitest 4 expect peers. `@types/node` 26 brings
`undici-types` 8.9.0. Direct dependency versions are otherwise unchanged.

`trust-policy-exclude` in `.npmrc` is not a pnpm 12 setting. The same
exclusion now lives in `pnpm-workspace.yaml` as `trustPolicyExclude`.
`allowBuilds` was already in that file; there is no `onlyBuiltDependencies`
shim.

## zudo-doc 15.0.3 — 2026-12-02

The workspace, engine, docs, external fixtures, and generated starter move
`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` to 15.0.3.
`create-zudo-doc` 15.0.3 is the same release. The engine zudo-doc peer floor
follows the installed version: `^15.0.3`. zfb stays `^8.1.4` and zdtp stays
`^0.10.3`.

zudo-doc 15.0.3 raises its ZFB peers to `^8.1.4`. Its optional zdtp peer stays
`^0.10.0`. `run-parallel` passes script flags with the separator each package
manager requires. `dev:stable` watches `pages/` recursively and `zfb.config.ts`
by filename. history-server 15.0.3 has no package-specific changes.
`create-zudo-doc` 15.0.3 generates the same flag forwarding and pins new
projects to ZFB 8.1.4 and, when the design token panel is on, zdtp 0.10.3.
The published `templates/` tree and `tsconfig.base.json` are unchanged, so
the host scaffold is not regenerated. Snapshot comments move to 15.0.3.
`doc/` already runs `run-parallel` as `dev:zfb` plus `dev:sources`.

Provenance: tag `v15.0.3` and `zudo-doc-v15.0.3` peel to
`f7d47ad06eec04f792d45501be843d99f1949d16`. `create-zudo-doc@15.0.3` gitHead
is that commit. `@takazudo/zudo-doc` publishes no gitHead.

## ZFB 8.1.4 and zdtp 0.10.3 — 2026-12-02

The workspace, engine, docs, demo, external fixtures, and generated starter
move the ZFB family to 8.1.4 and `@takazudo/zdtp` to 0.10.3. `@takazudo/zudo-doc`
and `@takazudo/zudo-doc-history-server` remain the published 15.0.2 packages.
15.0.3 is tagged in zudolab/zudo-doc and is not on npm yet, so this lockfile
keeps 15.0.2. Engine peers follow the installed versions: zfb `^8.1.4`,
zdtp `^0.10.3`, zudo-doc `^15.0.2`. `zfb-runtime` 8.1.4 peers `@takazudo/zfb`
at the exact version `8.1.4`. zdtp 0.10.3 keeps its optional `@takazudo/zfb`
peer at `^8.0.0`.

The demo-ui Wind explain fixture records compiler 8.1.4 and the matching
provenance hash. The 343 explanations are unchanged.

zfb 8.1.3 has no package-specific changes. zfb 8.1.4 keeps a rendered page
when a public file copies onto the same destination, serves browser-encoded
public filenames, preserves middleware queries in preview, and keeps
reference links, MDX soft breaks, and root-relative links. `zfb-md-wasm`
8.1.4 carries the markdown fixes. zdtp 0.10.3 adopts ZFB 8.1.4 in its own
package and docs host and documents `dev:zfb` argument forwarding. No host
call site changes.

Provenance: zfb tag `v8.1.4` (`gitHead`
`2ebf2e0dfe703b638df62b3ded19f5e99a9fa288`, Takazudo/zudo-front-builder).
zdtp tag `v0.10.3` (commit `98bd682fcc6bbcc520cea225243fc73ebb2aff5e`;
npm publishes no `gitHead`).

## ZFB 8.1.2, zudo-doc 15.0.2, and zdtp 0.10.2 — 2026-12-01

The workspace, engine, docs, demo, external fixtures, and generated starter
track ZFB 8.1.2, zdtp 0.10.2, and zudo-doc and its history server 15.0.2.
The engine peers follow the tested versions. zudo-doc declares ZFB peers
at `^8.1.2`, and zdtp 0.10.2 accepts ZFB 8.

The lock also updates CodeMirror view and language packages, DOMPurify,
Playwright, html-validate, Node 24 types, and jest-dom. jest-dom 8 supports
Vitest 5 and Testing Library DOM 10. The React fixture updates Monaco and
React types and keeps its DOMPurify resolver pointed at the installed
sanitizer. The starter and descriptor fixtures retain the TypeScript 5.9
consumer lane.

Compatible transitive fixes are locked at fast-uri 3.1.9, glob 13.0.7,
Hono 4.13.23, and ws 8.23.1. The remaining glob and minimatch advisories
require newer majors than the published formatter and token linter allow.

## zfb 8.1.0, zudo-doc 15.0.1, and zdtp 0.10.1 adopted — 2026-11-30

The workspace, the engine, `doc/`, `apps/demo`, the consumer fixtures and the
generated starter move to the zfb 8.1.0 family, `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` 15.0.1, and `@takazudo/zdtp` 0.10.1. zfb
8.1.0 only adds the opt-in `injectHeadAssets = false` page export; zudo-doc
15.0.1 raises its zfb peers to `^8.1.0` and pins zdtp 0.10.1. Engine peers
follow: zfb `^8.1.0`, zudo-doc `^15.0.1`, zdtp `^0.10.1`. No host code change.

Provenance: zfb tag `v8.1.0` (`gitHead`
`6faf79307fcf2216586201958cf8de00c9451cf5`). zudo-doc tag `v15.0.1` (commit
`0dc02bad4c448444e52fc83734627150ff2b2edf`). zdtp tag `v0.10.1`.

## zfb 8.0.0, zudo-doc 15.0.0, and zdtp 0.10.0 adopted — 2026-11-29

The workspace, the engine, `doc/`, `apps/demo`, the consumer fixtures and the
generated starter move to `@takazudo/zfb` / `zfb-runtime` / `zfb-md-wasm`
8.0.0, `@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` 15.0.0,
and `@takazudo/zdtp` 0.10.0. zfb 8 removes the global `getCollection` /
`getEntry` helpers. Pages read `ctx.content` (`list` / `get` / `prepare` /
`readSource`), content ids replace `entry.slug`, and `getStaticProps` returns
`{ props }`. zudo-doc 15 adds `loadDocsCorpus`, `createRouteContextLoader`,
`createChromeLoader`, and `getDocPageStaticProps`. `createRouteContext` takes
`{ stableDocs }`. The host drops `pages/_data.ts` and the nav-source cache;
footer tags go through `loadTagsForLocale(lang, stableDocs)`. Peers are zfb
`^8.0.0`, zudo-doc `^15.0.0`, and zdtp `^0.10.0`. Node.js 24 is required,
including `create-zudo-sg`.

Provenance: zfb tag `v8.0.0` (`gitHead`
`1f3bcd4cd5c64118f7b568ac956512e74763fd52`, Takazudo/zudo-front-builder).
zudo-doc tag `v15.0.0` (zudolab/zudo-doc; npm publishes no `gitHead`). zdtp
0.10.0 peers `@takazudo/zfb` at `^8.0.0` only.

Also folded in current registry patches: jsdom 31.0.1, `@codemirror/commands`
6.11.2, postcss 8.5.34, msw 3.0.8, `@playwright/test` 1.65.1, plus html-validate
11.23.0, lefthook 2.2.4, vite 8.4.0, and vitest 5.1.2.

## zudo-doc 14.0.0 and zdtp 0.9.10 adopted — 2026-11-24

The workspace, the engine, `doc/`, the consumer fixtures and the generated
starter adopt published `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` 14.0.0 and `@takazudo/zdtp` 0.9.10, on
top of the ZFB 7.2.0 family already on main. zudo-doc 14.0.0 requires the
ZFB family at `^7.2.0` and history-server at `^14.0.0`. zdtp 0.9.10 still
accepts `@takazudo/zfb` `^5.1.2 || ^6.0.0 || ^7.0.0`. Under the tested-floor
policy (ADR §13), the engine peer floors move to zudo-doc `^14.0.0` and
zdtp `^0.9.10`. The zfb floor stays `^7.2.0`. `@takazudo/zudo-sg` and
`create-zudo-sg` versions are not bumped in this change.

These packages publish no `gitHead`. Provenance is the GitHub tag
`zudo-doc-v14.0.0` (annotated tag `c15c4779d2be3be439fb02d5b1304a94807ce96d`,
commit `30d25a048c5a4b1abdb03b63a1dbb6e8e559b747`; `create-zudo-doc` tag
`v14.0.0` peels to the same commit) and zdtp tag `v0.9.10` (commit
`d2de068dca98656e56f22c65854c30658afde10e`).

### Upstream impact

- `@takazudo/zudo-doc` 13.0.1→14.0.0 (zudolab/zudo-doc, tag
  `zudo-doc-v14.0.0`): breaking. `claudeResources` and `codexResources`, and
  the `plugins/claude-resources` and `plugins/codex-resources` plugins, are
  removed. The same content is `docSources` with the `claude-code` or
  `codex` preset. Old routes such as `/docs/claude-skills/…` are not
  redirected; pages live under the source mount, `/docs/claude/skills/…`.
  Consumer impact: `doc/zfb.config.ts` replaces `claudeResources` with a
  `claude-code` preset (`root: "../.claude"`, `scanRoot: ".."`), narrows
  `defaultLocaleOnlyPrefixes` to `/docs/claude/`, and drops the retired
  `claude-md` / `claude-skills` entries from `siteTreeNavSecondary`. `doc/`
  runs `zudo-doc sources watch` beside `zfb dev`. The root host had both
  resource settings set to `false`; those keys are removed. `tsconfig.base.json`
  is absent from the tarball diff (blob
  `f052aebac2b57fd447455490f6d2122a0ba372e4`); only snapshot comments move.
- `@takazudo/zudo-doc-history-server` 13.0.1→14.0.0: changelog says no
  package-specific changes. The root pin moves to 14.0.0. `doc/` still
  leaves doc history off, so history-server is not added there.
- `@takazudo/zdtp` 0.9.9→0.9.10 (Takazudo/zudo-design-token-panel, tag
  `v0.9.10`): changelog is a dependency bump onto zfb 7.2.0. The zfb peer
  is unchanged. Consumer impact: the peer floor. No product call site changes.
- `create-zudo-doc` 13.0.1→14.0.0: `templates/` is unchanged.
  `dist/scaffold.js` moves the pins above, optional Wrangler to 4.167.0,
  and generates `docSources` gitignore lines plus a `dev:sources` sidecar.
  `doc/` does not enable MCP or deploy, so Wrangler is not adopted. The
  gitignore and dev sidecar are adopted because this workspace publishes
  Claude sources.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` and
`file:.tarball/zudo-sg-engine.tgz`.

## ZFB 7.2.0 adopted — 2026-11-24

The workspace, the engine, `doc/`, the consumer fixtures and the generated
starter adopt the published ZFB 7.2.0 family (`@takazudo/zfb`,
`zfb-runtime`, `zfb-md-wasm`). `@takazudo/zudo-doc`,
`@takazudo/zudo-doc-history-server` and `@takazudo/zdtp` stay at 13.0.1 /
0.9.9. Those two lines are being released upstream in parallel; this change
does not guess their next versions. zudo-doc 13.0.1 peers the ZFB family at
`^7.1.0`, and zdtp 0.9.9 accepts `@takazudo/zfb`
`^5.1.2 || ^6.0.0 || ^7.0.0`, both of which install 7.2.0. `zfb-runtime`
7.2.0 peers `@takazudo/zfb` at the exact version `7.2.0`, so the family
moves together. Under the tested-floor policy (ADR §13), the engine zfb
peer floor moves to `^7.2.0`. The zudo-doc and zdtp floors stay `^13.0.1`
and `^0.9.9` until those packages are adopted. `@takazudo/zudo-sg` and
`create-zudo-sg` versions are not bumped here.

`@takazudo/zfb-slugify` and the platform carriers, including
`@takazudo/zfb-linux-arm64-gnu`, move to 7.2.0. These packages publish no
`gitHead`; provenance is the GitHub tag `v7.2.0` (commit
`a752204e85426093de9c00304aa35e58dc97ea9e`).

### Upstream impact

- `@takazudo/zfb` 7.1.0→7.2.0 (Takazudo/zudo-front-builder, tag `v7.2.0`):
  dev-only trailing-slash dispatch for request-time pages when
  `trailingSlash` is true, a dev 404 reason header, an opt-in
  `ZFB_DEV_PROVENANCE_TRACE`, and dev refresh fixes. `zfb build` and
  production routing stay strict. The published tarball's public type
  change is the `trailingSlash` doc comment. Consumer impact: none found.
  No call site sets the new dev router option.
- `@takazudo/zfb-runtime` 7.1.0→7.2.0: adds optional
  `devTrailingSlashDispatch` and `devTrailingSlashLookupPath`. The default
  router stays strict. This repo does not call `createPageRouter` with
  that option. Consumer impact: none found.
- `@takazudo/zfb-md-wasm` 7.1.0→7.2.0: no package-specific changes. The
  tarball rebuilds wasm artifacts; this repo does not pin those digests.

`create-zudo-doc` stays at 13.0.1 (npm `latest`). Its vendored scaffold is
not regenerated. `doc/package.json` takes the ZFB 7.2.0 pins ahead of that
scaffold. Details: `ZUDO_DEPS_PINS.md`.

### Other outdated dependencies

Open Dependabot pull requests judged with this adoption:

- Adopted from #1088: Vite 8.3.7→8.3.8 in the workspace, the engine, the
  demo, `create-zudo-sg`, and the engine-host fixture. The 8.3.8 notes are
  bugfixes and CSS/dev performance. This repo does not set
  `build.cssCodeSplit: false`. CI on #1088 was green.
- Adopted from #1087 and #1091: `diff` 8.0.4→9.0.0. zudo-doc 13.0.1 already
  peers `^8.0.0 || ^9.0.0`. The 2026-11-10 "not adopted" note applied to
  zudo-doc 10.0.1, which peered `^8` only. This repo does not import
  `diff`. The root and `doc/` ranges become `^9.0.0`; the foreign fixtures
  follow. CI on both pull requests was green.
- Adopted from #1089 and #1090 together: React and ReactDOM 19.3.0→19.3.1
  in `fixtures/react-descriptor-host`. Each pull request alone failed
  React Descriptor Host Foreign Install (`page.waitForFunction` timeout)
  while installing a split pair. `@types/react` and `@types/react-dom`
  stay at 19.3.0; 19.3.1 types are not published.
- Not adopted: #1086, MSW 3.0.4→3.0.6. The contact-preview worker is the
  generated 3.0.4 script (`public/mockServiceWorker.js`, checksum
  `0bd5af64c8dc112df5e0c5e9c8a2b15a`) and the smoke test asserts that
  pair. The pull request does not regenerate the worker. Left open.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` and
`file:.tarball/zudo-sg-engine.tgz`.

## zdtp 0.9.9 and zudo-doc 13.0.1 adopted — 2026-11-19

The workspace, the engine, `doc/`, the consumer fixtures and the generated
starter adopt published `@takazudo/zdtp` 0.9.9, `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` 13.0.1, on top of the ZFB 7.1.0 family
already adopted in this branch. zudo-doc 13.0.1 requires the ZFB family at
`^7.1.0`. zdtp 0.9.9 still accepts `@takazudo/zfb`
`^5.1.2 || ^6.0.0 || ^7.0.0`. Under the tested-floor policy (ADR §13), the
engine peer floors move to zudo-doc `^13.0.1` and zdtp `^0.9.9`. The zfb
floor stays `^7.1.0`. `@takazudo/zudo-sg` and `create-zudo-sg` versions are
not bumped here.

### Upstream impact

- `@takazudo/zdtp` 0.9.8→0.9.9 (Takazudo/zudo-design-token-panel, tag
  `v0.9.9`): changelog is a dependency bump onto zfb 7.1.0 and zudo-doc 13,
  plus a consumer-test expectation. The zfb peer is unchanged. Consumer
  impact: the peer floor. No product call site changes.
- `@takazudo/zudo-doc` 13.0.0→13.0.1 (zudolab/zudo-doc, tag
  `zudo-doc-v13.0.1`, commit `bc75e37cea1e383518d4cac27df8dcc6eb2b9a8c`):
  the tarball changes `package.json` and `CHANGELOG.md` only. The ZFB peer
  becomes `^7.1.0`, which this repo already installs. `tsconfig.base.json`
  is absent from the diff. Consumer impact: the peer floor and the snapshot
  comments.
- `@takazudo/zudo-doc-history-server` 13.0.0→13.0.1: changelog says no
  package-specific changes. The root pin moves to 13.0.1. `doc/` still
  leaves doc history off, so history-server is not added there.
- `create-zudo-doc` 13.0.0→13.0.1: `templates/` is unchanged.
  `dist/scaffold.js` moves the pins above and optional Wrangler to 4.165.0.
  `doc/` does not enable MCP or deploy, so Wrangler is not adopted.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` and
`file:.tarball/zudo-sg-engine.tgz`.

## ZFB 7.1.0 adopted — 2026-11-19

The workspace, the engine, `doc/`, the consumer fixtures and the generated
starter adopt the published ZFB 7.1.0 family (`@takazudo/zfb`,
`zfb-runtime`, `zfb-md-wasm`). `@takazudo/zudo-doc`,
`@takazudo/zudo-doc-history-server` and `@takazudo/zdtp` stay at 13.0.0 /
0.9.8. Those two lines are being released upstream in parallel; this change
does not guess their next versions. zudo-doc 13.0.0 peers the ZFB family at
`^7.0.0`, and zdtp 0.9.8 accepts `@takazudo/zfb` `^5.1.2 || ^6.0.0 || ^7.0.0`,
both of which install 7.1.0. Under the tested-floor policy (ADR §13), the
engine zfb peer floor moves to `^7.1.0`. The zudo-doc and zdtp floors stay
`^13.0.0` and `^0.9.8` until those packages are adopted. `@takazudo/zudo-sg`
and `create-zudo-sg` versions are not bumped here.

ZFB 7.1.0 publishes the Linux arm64 npm carrier again, so
`@takazudo/zfb-linux-arm64-gnu` returns as an optional dependency.
`@takazudo/zfb-slugify` moves to 7.1.0. These packages publish no `gitHead`;
provenance is the GitHub tag `v7.1.0` (commit
`0cc567875e159f7251f89367cc475096aff5a6a8`).

### Upstream impact

- `@takazudo/zfb` 7.0.0→7.1.0 (Takazudo/zudo-front-builder, tag `v7.1.0`):
  restores `@takazudo/zfb-linux-arm64-gnu` and shares a bounded MDX cache
  across production build passes. Consumer impact: put the arm64 carrier
  back on the release-age excludes. No call-site API change.
- `@takazudo/zfb-runtime` 7.0.0→7.1.0: adds explicit stable-paths snapshots
  and a lightweight stable-paths entry, accepts typed snapshot inputs
  without index signatures, and preserves mutable paths consumer types.
  This repo does not call those new entries. Consumer impact: none found.
- `@takazudo/zfb-md-wasm` 7.0.0→7.1.0: no package-specific changes. The
  tarball rebuilds wasm artifacts; this repo does not pin those digests.

`create-zudo-doc` stays at 13.0.0 (npm `latest`). Its vendored scaffold is
not regenerated. `doc/package.json` takes the ZFB 7.1.0 pins ahead of that
scaffold, same as the earlier independent ZFB adoptions. Details:
`ZUDO_DEPS_PINS.md`.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` and
`file:.tarball/zudo-sg-engine.tgz`.

## ZFB 7.0.0, zudo-doc 13.0.0 and zdtp 0.9.8 adopted — 2026-11-16

The workspace, the engine, `doc/`, the consumer fixtures and the generated
starter adopt the published ZFB 7.0.0 family (`@takazudo/zfb`,
`zfb-runtime`, `zfb-md-wasm`), `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` 13.0.0, and `@takazudo/zdtp` 0.9.8.
The root also adopts `@takazudo/mdx-formatter` 1.3.1 and
`@takazudo/zudo-design-token-lint` 2.2.0. zudo-doc 13 peers the ZFB family
at `^7.0.0` and history-server at `^13.0.0` (optional). zdtp 0.9.8 accepts
`@takazudo/zfb` `^5.1.2 || ^6.0.0 || ^7.0.0`. Under the tested-floor policy
(ADR §13), the engine peer floors move to zfb `^7.0.0`, zudo-doc `^13.0.0`
and zdtp `^0.9.8`. `@takazudo/zudo-sg` and `create-zudo-sg` versions are not
bumped here.

ZFB 7 suspends the Linux arm64 npm CLI and CSS carrier, so
`@takazudo/zfb-linux-arm64-gnu` is no longer an optional dependency.
Release-age excludes drop that package. `@takazudo/zfb-slugify` moves to
7.0.0. Linux x64, macOS and Windows npm installs are unchanged. These
packages publish no `gitHead`; provenance is the GitHub tag.

### Upstream impact

- `@takazudo/zfb` 6.0.1→7.0.0 (Takazudo/zudo-front-builder, tag `v7.0.0`):
  the 7.0.0 breaking change is the Linux arm64 npm suspension. 6.1.x, which
  had not been adopted here, is bugfix-only for the packages this repo
  installs (public-asset ignore, stylesheet query preservation, prefetch
  strategy). Consumer impact: drop the arm64 carrier from release-age
  excludes. No call-site API change.
- `@takazudo/zfb-runtime` and `@takazudo/zfb-md-wasm` 6.0.1→7.0.0: runtime
  has no package-specific 7.0.0 change. md-wasm rebuilds artifacts and
  digests; this repo does not pin those digests.
- `@takazudo/zdtp` 0.9.5→0.9.8 (Takazudo/zudo-design-token-panel, tag
  `v0.9.8`): 0.9.6 and 0.9.7 are release-tooling only. 0.9.8 keeps the panel
  working when `localStorage` is blocked and accepts the ZFB 7 peer.
  Consumer impact: the peer floor. No product call site changes.
- `@takazudo/zudo-doc` 10.0.3→13.0.0 (zudolab/zudo-doc, tag
  `zudo-doc-v13.0.0`, commit `55265affb84bbcff409eae2fde9b13ac6ada591a`):
  11.0.0 removes Tauri and `findInPage` (12.0.0 throws if the key remains).
  The `./find-in-page` export is gone. 13.0.0 requires the ZFB 7 family and
  zdtp 0.9.8 for a design-token panel. Consumer impact: delete `findInPage`
  from `src/config/settings.ts` and the unused `.find-match` rules in
  `src/styles/global.css`. `contentSignals` is optional and left unset.
  `tsconfig.base.json` is byte-identical (blob
  `f052aebac2b57fd447455490f6d2122a0ba372e4`); only snapshot comments move.
- `@takazudo/zudo-doc-history-server` 10.0.3→13.0.0: changelog says no
  package-specific changes at 11, 12 and 13. The peer floor is `^13.0.0`.
- `@takazudo/mdx-formatter` 1.3.0→1.3.1 (tag `v1.3.1`): formatter behavior
  unchanged. Consumer impact: none.
- `@takazudo/zudo-design-token-lint` 2.1.3→2.2.0 (tag `v2.2.0`): opt-in
  `arbitraryValues` check, enabled by the built-in z-index preset. This
  repo's `.design-token-lint.json` does not use that preset. Consumer
  impact: none.

`create-zudo-doc` 10.0.3→13.0.0 template diff (git, tag `v13.0.0`, same
commit `55265aff`): `templates/base/` and `setup-doc-skill.sh` are unchanged.
The design-system skill template drops the removed find-in-page clause; that
hunk is adopted in `.claude/skills/zudo-doc-design-system/SKILL.md`. Tauri
scaffold templates are deleted upstream and were not vendored here. Scaffold
pins move to ZFB 7.0.0, zudo-doc `^13.0.0`, history-server `^13.0.0` and
zdtp 0.9.8; `doc/package.json` adopts the ZFB and zudo-doc pins. It does not
enable doc history, the design-token panel, MCP or deploy, so history-server,
zdtp and the Wrangler 4.163.0 pin are not added. Details:
`ZUDO_DEPS_PINS.md`.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` and
`file:.tarball/zudo-sg-engine.tgz`.

## zdtp 0.9.5 and zudo-design-token-lint 2.1.3 adopted — 2026-11-12

The workspace, the engine, the consumer fixtures and the generated starter
adopt published `@takazudo/zdtp` 0.9.5. The root adopts
`@takazudo/zudo-design-token-lint` 2.1.3. zdtp 0.9.5 still declares its
optional zfb peer as `^5.1.2 || ^6.0.0`, which installed ZFB 6.0.1 satisfies.
zudo-doc 10.0.3's zdtp peer (`... || ^0.9.0`) is satisfied too. Under the
tested-floor policy (ADR §13), the engine peer floor advances to zdtp
`^0.9.5`: `check:peer-floors` requires the peer to be exactly `^<root pin>`.
The starter template is regenerated with `pnpm sync:create-template`, which
moves its zdtp pin and its `minimumReleaseAgeExclude` entry to 0.9.5. The
root `minimumReleaseAgeExclude` now allowlists
`@takazudo/zudo-design-token-lint` by name, like zudo-doc, zdtp and the zfb
family (`@takazudo/mdx-formatter` is still not on that list). `@takazudo/zudo-sg` and `create-zudo-sg` versions are not bumped
here. zfb 6.0.1, zudo-doc / history-server 10.0.3 and mdx-formatter 1.3.0
were already current.

### Upstream impact

Registry tarballs are the consumer-facing source of truth.

- `@takazudo/zdtp` 0.9.4→0.9.5 (Takazudo/zudo-design-token-panel): the
  changelog lists only release-tooling work (a shared release gate, registry
  verification, Trusted Publishing CI; Takazudo/zudo-design-token-panel#1115). In the published
  tarball, `dist/` differs only in renamed chunk hashes
  (`index-DNwrAO1n.js`→`index-lqAeJ6Lo.js`,
  `index-D0AhMv3e.js`→`index-BmzFtRW3.js`) and the imports that reference
  them. `exports`, peers and dependencies are unchanged. Consumer impact:
  none in product code.
- `@takazudo/zudo-design-token-lint` 2.1.0→2.1.3: the published tarball
  differs only in the `package.json` version. Consumer impact: none.

No vendored create-zudo-doc artifact changes, so `ZUDO_DEPS_PINS.md` has no
new entry. Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*`
in the root and `packages/demo-ui`, and `file:.tarball/zudo-sg-engine.tgz` in
the three fixtures.

## zudo-doc 10.0.3 adopted — 2026-11-11

The workspace, `doc/`, consumer fixtures and the generated starter adopt
published `@takazudo/zudo-doc` / `zudo-doc-history-server` 10.0.3. zudo-doc
10.0.3 still peers the ZFB family at `^6.0.1`, zdtp at
`^0.5.2 || ^0.6.0 || ^0.7.0 || ^0.8.0 || ^0.9.0`, and history-server at
`^10.0.0`. Installed ZFB 6.0.1 and zdtp 0.9.4 satisfy those peers. The
engine peer floor advances to zudo-doc `^10.0.3` under the tested-floor
policy (ADR §13): `check:peer-floors` requires the peer to be exactly
`^<root pin>`. The published 10.0.3 packages add no API that product code
needs. `@takazudo/zudo-sg` and `create-zudo-sg` versions are not bumped and
nothing is published from this change. mdx-formatter 1.3.0,
zudo-design-token-lint 2.1.0, zfb 6.0.1, and zdtp 0.9.4 were already current.

### Upstream impact

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` publish no
`gitHead`. Verified tags: `zudo-doc-v10.0.2`
`76e44dbc058f4876ca9ffd09b5151deb95d3bfbe` → `zudo-doc-v10.0.3`
`c7210d5cbb26c3b765271b71c0c8effd01f54995`, and the matching history-server
tags on those same commits. `create-zudo-doc@10.0.3` gitHead
`c7210d5cbb26c3b765271b71c0c8effd01f54995` is the `v10.0.3` tag. Registry
tarballs are the consumer-facing source of truth.

- `@takazudo/zudo-doc` 10.0.2→10.0.3 (zudolab/zudo-doc, `packages/zudo-doc`):
  the changelog says "No package-specific changes." The published tarball
  differs only in `CHANGELOG.md` and `package.json` (the version, the
  history-server devDependency pin `10.0.3`, and the vitest devDependency
  `5.1.0`). Peers, `exports`, and `dist/` are unchanged, including
  `tsconfig.base.json`. The git range also edits `current-path/index.ts`
  comments and test files; those comments are not in the published tarball.
  Consumer impact: none in product code.
- `@takazudo/zudo-doc-history-server` 10.0.2→10.0.3: the changelog says
  "No package-specific changes." The published tarball differs only in
  `CHANGELOG.md` and `package.json` (the version and the vitest
  devDependency). `dist/` is unchanged. `doc/` does not enable doc history.
  Consumer impact: none.
- `create-zudo-doc` 10.0.2→10.0.3: `templates/` is byte-identical.
  `dist/scaffold.js` and `dist/scaffold.d.ts` move `ZUDO_DOC_PIN` and the
  history-server pin to `^10.0.3`. This repo does not vendor that generator.
  The workspace already pins zdtp 0.9.4.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` in the root
and `packages/demo-ui`, and `file:.tarball/zudo-sg-engine.tgz` in the three
fixtures. The generated starter's `@takazudo/zudo-sg` range stays `^0.9.1`.

## zudo-doc 10.0.2 and zdtp 0.9.4 adopted — 2026-11-11

The workspace, `doc/`, consumer fixtures and the generated starter adopt
published `@takazudo/zudo-doc` / `zudo-doc-history-server` 10.0.2 and
`@takazudo/zdtp` 0.9.4. zudo-doc 10.0.2 still peers the ZFB family at
`^6.0.1`, zdtp at `^0.5.2 || ^0.6.0 || ^0.7.0 || ^0.8.0 || ^0.9.0`, and
history-server at `^10.0.0`. Installed ZFB 6.0.1 satisfies the zfb peer.
zdtp 0.9.4's optional zfb peer stays `^5.1.2 || ^6.0.0`. The engine peer
floors advance to zudo-doc `^10.0.2` and zdtp `^0.9.4` under the
tested-floor policy (ADR §13). `@takazudo/zudo-sg` and `create-zudo-sg`
versions are not bumped and nothing is published from this change.
mdx-formatter 1.3.0, zudo-design-token-lint 2.1.0, and zfb 6.0.1 were
already current.

### Upstream impact

`@takazudo/zudo-doc`, `@takazudo/zudo-doc-history-server`, and `@takazudo/zdtp`
publish no `gitHead`. Verified tags: `zudo-doc-v10.0.1`
`a61351eb54fe500d34fdb3b696f019864959ad9d` → `zudo-doc-v10.0.2`
`76e44dbc058f4876ca9ffd09b5151deb95d3bfbe`, the matching history-server tags
on those same commits, and `v0.9.3`
`27f1bf8a2f45f734324d52746d8f4571d017aab0` → `v0.9.4`
`872cf4d77fa1db201357c3641933a34ff21689d4` on
Takazudo/zudo-design-token-panel. `create-zudo-doc@10.0.2` gitHead
`4062ac5c581df130656e2a6bfabe6d680077a594` is the `v10.0.2` tag. Registry
tarballs are the consumer-facing source of truth.

- `@takazudo/zudo-doc` 10.0.1→10.0.2 (zudolab/zudo-doc, `packages/zudo-doc`):
  the changelog only widens the optional `diff` peer to `^8.0.0 || ^9.0.0`.
  No export rename. Declaration emit reorders some unions and rewrites the
  robots default export as a function type; both are TypeScript 7 emit
  differences, not API changes. Consumer impact: none in product code.
  `diff` stays on 8.x because the peer does not require 9.
- `@takazudo/zudo-doc-history-server` 10.0.1→10.0.2: the changelog says
  "No package-specific changes." The published `.d.ts` files switch from
  bundled `export { }` to per-declaration `export` because the package
  build now runs `tsc` after tsup. New `args.d.ts`, `server.d.ts`, and
  `shared.d.ts` are that emit split. `doc/` does not enable doc history.
  Consumer impact: none.
- `@takazudo/zdtp` 0.9.3→0.9.4 (Takazudo/zudo-design-token-panel,
  `packages/zdtp`): the changelog and source diff are docs, demos, and
  tests. `src/config/color-scheme-utils.ts` changes comments only. Package
  `exports` and peers are unchanged (`@takazudo/zfb` optional
  `^5.1.2 || ^6.0.0`). Published chunk filenames were rebuilt. Consumer
  impact: none found — plain bump.
- `create-zudo-doc` 10.0.1→10.0.2: `templates/` is byte-identical.
  `dist/scaffold.js` moves the pins listed in `ZUDO_DEPS_PINS.md`.
  `dist/prompts.js` null-checks a missing `@clack/prompts` 1.x value.
  The generated `typescript: ^7.0.2` pin is not copied onto `doc/`, which
  keeps its TypeScript 6/7 alias split.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` in the root
and `packages/demo-ui`, and `file:.tarball/zudo-sg-engine.tgz` in the three
fixtures. The generated starter's `@takazudo/zudo-sg` range stays `^0.9.1`.

## zudo-doc 10.0.1 adopted — 2026-11-10

The workspace, `doc/`, consumer fixtures and the generated starter adopt
published `@takazudo/zudo-doc` / `zudo-doc-history-server` 10.0.1. zudo-doc
10.0.1 still peers the ZFB family at `^6.0.1`, zdtp at
`^0.5.2 || ^0.6.0 || ^0.7.0 || ^0.8.0 || ^0.9.0`, and history-server at
`^10.0.0`, so 10.0.1 satisfies that peer and the installed ZFB 6.0.1 / zdtp
0.9.3 pins stay. The engine's zudo-doc peer floor advances to `^10.0.1`
under the tested-floor policy (ADR §13). `@takazudo/zudo-sg` and
`create-zudo-sg` versions are not bumped and nothing is published from this
change. mdx-formatter 1.3.0, zudo-design-token-lint 2.1.0, zfb 6.0.1 and
zdtp 0.9.3 were already current.

### Upstream impact

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` publish no
`gitHead`. `create-zudo-doc@10.0.1` gitHead
`a61351eb54fe500d34fdb3b696f019864959ad9d` is the `release: v10.0.1` merge
on zudolab/zudo-doc. Registry tarballs are the consumer-facing source of
truth (`npm diff` 10.0.0→10.0.1).

- `@takazudo/zudo-doc` 10.0.0→10.0.1 (zudolab/zudo-doc, `packages/zudo-doc`,
  changelog commit `7e5c783b`): the theme CLI treats `` `${...}` `` spans as
  opaque, so list/apply can still read a later `themePack`. An omitted
  `themePack` is reported as detected Graphite. A real config syntax error
  is printed instead of the generic unreadable fallback. Apply still refuses
  a value it cannot safely replace. Theme-pack CSS changes are comments
  only (Classic's slug is `"classic"`, not the reserved `"default"` pack).
  No export rename. This repo does not shell out to the theme CLI.
  `themePack: "default"` on the root host stays; `doc/` still omits it.
  Consumer impact: none in product code.
- `@takazudo/zudo-doc-history-server` 10.0.0→10.0.1: version and changelog
  only ("No package-specific changes"). Consumer impact: none.
- `create-zudo-doc` 10.0.0→10.0.1 (changelog `f2e9ef42`): help text says
  `"default"` aliases Graphite and Classic's slug is `"classic"`. The only
  template change is a comment in `pages/docs/[[...slug]].tsx` naming
  `DocHistoryBoundary` from `@takazudo/zudo-doc/doc-history-area`. That
  comment is adopted in `doc/pages/docs/[[...slug]].tsx`. The local fork
  still says `DesignTokenPanelBootstrap` without upstream's "server
  boundary" wording. Scaffold pins move to `^10.0.1`. `doc/` does not
  enable doc history or MCP, so the Wrangler comment correction does not
  change `doc/package.json`. `tsconfig.base.json` is absent from the
  tarball diff, so the snapshot reconciliation is a no-op apart from
  comments.

Left untouched (non-registry): `@takazudo/zudo-sg` `workspace:*` in the root
and `packages/demo-ui`, and `file:.tarball/zudo-sg-engine.tgz` in the three
fixtures. The generated starter's `@takazudo/zudo-sg` range stays `^0.9.0`.

## Other outdated dependencies — 2026-11-10

`pnpm outdated -r` after the toolchain bumps, and the GitHub Actions pins:

- Adopted: KaTeX 0.19.1, `@codemirror/view` 6.43.15 (one copy, via a
  `pnpm-workspace.yaml` override so the language packages do not keep
  6.43.14), `@types/node` 24.19.2, html-validate 11.21.0, lefthook 2.2.2,
  jsdom 31.0.0, tsup 9.0.0.
- Not adopted: MSW 3.0.4. The styleguide build bundles `msw` / `msw/browser`
  from the contact-form preview demo. MSW 3 pulls `debug/src/node.js`, and
  the bundler fails with `Could not resolve "tty"`
  (`node_modules/msw/node_modules/@mswjs/interceptors/node_modules/debug/src/node.js`).
  Stayed on 2.15.0, the newest 2.x. CI Build and Build Styleguide Site
  failed on 3.0.4; this revert is the fix.
  `actions/checkout` was already commit `3d3c42e5`, which is v7.0.1; the
  workflow comments now say that. `actions/download-artifact` 8.0.2,
  `actions/github-script` 9.0.0, `actions/setup-node` 7.1.0, and
  `actions/cache` v6 (tag points at 6.1.0) were already current.
- Not adopted: `diff` 9.0.0. `@takazudo/zudo-doc@10.0.1` peers `diff` at
  `^8.0.0`, so 9 does not satisfy the peer.
- Not adopted: `@types/node` 26. The workspace engines are Node `>=24 <25`.
  24.19.2 matches that runtime. Types for Node 26 describe APIs this
  process does not have.

## Vite 8.3.7, Vitest 5.1.0, and happy-dom 21.0.4 — 2026-11-10

These replace Vite 7.3.5, Vitest 4.1.11, and happy-dom 20.14.6. Newer than
the open Dependabot PRs: Vite 8.3.7 (PR #1013 named 8.3.6) and the same
happy-dom 21.0.4 / Vitest 5.1.0 those PRs named.

- Vite 8 transforms JSX with OXC and ignores `esbuild.jsxImportSource`.
  Every Vitest config now sets `oxc.jsx.importSource` to
  `@takazudo/zfb/zudo-react`. Without that, test files that contain JSX
  import `react/jsx-dev-runtime`.
- happy-dom 21 leaves `iframe.contentDocument` null unless
  `enableIframePageLoading` is true. The Vitest setups turn that on and
  keep `navigation.disableChildFrameNavigation` so preview `src` values
  are not fetched.
- Vitest 5's `Assertion` takes two type parameters. demo-ui typecheck
  includes `vitest.setup.ts`, which imports
  `@testing-library/jest-dom/vitest`, so the DOM matchers stay on `expect`.
  That import is centralized in `vitest-jest-dom.ts` so `expect.extend`
  runs once per worker.
- In the package-scoped styleguide Vitest config, `rejects.toThrow` reports
  an empty message for `runtime-controller` rejections whose `error.message`
  is set. Those assertions read the message directly.

## ZFB 6.0.1, zudo-doc 10.0.0 and zdtp 0.9.3 adopted — 2026-11-10

The workspace, `apps/demo`, `doc/`, consumer fixtures and the generated
starter adopt published `@takazudo/zfb`, `zfb-runtime` and `zfb-md-wasm`
6.0.1, `@takazudo/zudo-doc` / `zudo-doc-history-server` 10.0.0, and
`@takazudo/zdtp` 0.9.3. zudo-doc 10 peers the ZFB family at `^6.0.1` and
history-server at `^10.0.0`. The engine and demo-ui peer floors advance to
`^6.0.1` / `^10.0.0` / `^0.9.3` under the tested-floor policy (ADR §13).
`^6.0.1` does not include zfb 5, and `^10.0.0` does not include zudo-doc 9,
so this is a breaking peer move for `@takazudo/zudo-sg` (Scheme B minor,
0.8.3 → 0.9.0) and is not published from this change. Release-age exceptions
for the exact-pinned ZFB native binaries and `zfb-slugify` move to 6.0.1.
mdx-formatter 1.3.0 and zudo-design-token-lint 2.1.0 were already current.

### Upstream impact

Published packages carry no `gitHead`. Release tags were verified in the
source repos (`v5.2.2`…`v6.0.1` on Takazudo/zudo-front-builder,
`zudo-doc-v9.1.4`…`zudo-doc-v10.0.0` and the matching history-server tags on
zudolab/zudo-doc, `v0.9.0`…`v0.9.3` on Takazudo/zudo-design-token-panel).
The registry tarballs are the consumer-facing source of truth.

- `zfb` 5.2.2→6.0.1: the npm tarball's JavaScript surface is unchanged
  (package metadata, changelog pointer, README). v6.0.0 removes esbuild.
  Setting `ZFB_BUNDLER`, `ZFB_ROLLDOWN_PROTOTYPE`, or `ZFB_ESBUILD_BIN`
  fails startup. None are set in this repo. HTML minification keeps
  `&amp;`, and zudo-wind reads interpolations inside `<script>` markup.
- `zfb-runtime` 6.0.1 has no package-specific changes from 6.0.0. 6.0.0
  leaves a few disconnected or reassociated form submissions to the browser.
- `zfb-md-wasm` 6.0.1 has no package-specific changelog entry. The tarball
  rebuilds the wasm and browser bundles (esbuild → rolldown in the package's
  own devDependency). No export rename.
- `zudo-doc` 10.0.0: `themePack: "default"` is now an alias for Graphite.
  Classic is `themePack: "classic"`. `DEFAULT_THEME_PACK_SLUG` is removed.
  This repo does not import that symbol. The root host keeps
  `themePack: "default"` and takes Graphite. `doc/` omits `themePack`, which
  already resolves to Graphite in light/dark mode. Peers move to the ZFB
  6.0.1 family. 9.1.5 only changes doc-history manifest injection, and
  `doc/` leaves doc history off.
- `zudo-doc-history-server` 10.0.0: version and changelog only.
- `zdtp` 0.9.3: built against zfb 6.0.1. Its zfb peer is
  `^5.1.2 || ^6.0.0`, which accepts 6.0.1. 0.9.1 adds a non-visual
  `data-zdtp-version` on the mounted shell. No JavaScript export change.

`create-zudo-doc` 9.1.4→10.0.0 keeps all 29 template files byte-identical.
`tsconfig.base.json` is byte-identical to 9.1.4. See `ZUDO_DEPS_PINS.md`.

## zudo-doc 9.1.4 adopted — 2026-11-07

The workspace, `doc/`, consumer fixtures and the generated starter adopt
published `@takazudo/zudo-doc` / `zudo-doc-history-server` 9.1.4. The engine's
zudo-doc peer floor advances to `^9.1.4` under the tested-floor policy
(ADR §13). Every other `@takazudo/*` dependency was already current: the ZFB
family at 5.2.2, zdtp 0.9.0, mdx-formatter 1.3.0 and
zudo-design-token-lint 2.1.0.

### Upstream impact

Per `npm diff` 9.1.3→9.1.4, `zudo-doc` changes only its version, its
history-server dev pin and its changelog ("No package-specific changes").
Peers are unchanged and no consumer-side edits were needed.
`create-zudo-doc` 9.1.4 brings worktree-correctness fixes to the doc skill
setup script; see `ZUDO_DEPS_PINS.md` for what `doc/` adopted.

## ZFB 5.2.2 and zudo-doc 9.1.3 adopted — 2026-11-06

The workspace, `apps/demo`, `doc/`, consumer fixtures and the generated
starter adopt published `@takazudo/zfb`, `zfb-runtime` and `zfb-md-wasm`
5.2.2 and `@takazudo/zudo-doc` / `zudo-doc-history-server` 9.1.3 together:
zudo-doc 9.1.3 peers the ZFB family at `^5.2.2`. The engine and demo-ui peer
floors advance to `^5.2.2` / `^9.1.3` under the tested-floor policy (ADR §13),
and the release-age exceptions for the exact-pinned ZFB native binaries and
`zfb-slugify` move to 5.2.2. All other `@takazudo/*` dependencies were
already current.

### Upstream impact

No published gitHead for either family, so the registry tarballs are the
source of truth (`npm diff` 5.2.0→5.2.2 and 9.1.2→9.1.3), cross-checked with
the zudo-front-builder v5.2.1/v5.2.2 release notes and the zudo-doc
changelog.

- `zfb`: package metadata only; the native binaries and `zfb-slugify`
  move with it.
- `zfb-runtime`: client-router fixes only — form submission now follows
  native browser encoding (URL-encoded entries, `text/plain`, submitter
  encoding, form ownership, controls shadowing form properties, modified
  submit activations) and SVG/xlink URLs resolve against the document base.
  No API or configuration change.
- `zfb-md-wasm`: rebuilt WASM artifacts, no package-specific changes.
- `zudo-doc` / history-server 9.1.3: peer/dev pins and changelog only; the
  base TypeScript config is byte-identical.

Consumer-side: the demo-ui Wind explain fixture was regenerated (only its
compiler version and config hash change; all 343 class outcomes are
identical). `create-zudo-doc` 9.1.3 also adds an `AUTHORING.md` editorial
policy and a setup-doc-skill placement check; see `ZUDO_DEPS_PINS.md` for
what `doc/` adopted.

### Verification

Node 24.13.1 / pnpm 11.5.2: install and frozen reinstall passed. `pnpm check`
passed (peer floors, 14 initializer tests, engine/package/type contracts,
host/demo typechecks), as did `pnpm check:create-template` and the doc check.
The demo-ui story suites passed 4 files / 304 tests, including Wind explain
coverage against the regenerated fixture. Root unit tests passed 179 files /
1,645 tests. Guarded root, demo and doc builds passed (89, 74 and 56 pages).
`doc/scripts` setup-doc-skill tests passed (3). Chromium, slow and
packed-consumer checks are left to current-head CI.

## zudo-doc 9.1.2 adopted — 2026-11-03

The workspace, consumer fixtures and generated starter adopt published
`@takazudo/zudo-doc` 9.1.2; the root history-server pin also moves to 9.1.2.
The engine peer floor advances to `^9.1.2` under the existing tested-floor
policy. ZFB remains at 5.2.0.

### Upstream impact

The release source is `4b5b54e3e0f383cfbf1e7b6038c6b65ee7c5f9d2`
(zudolab/zudo-doc#4695), after the ZFB adoption in #4694. Compared the
registry tarballs for 9.1.1 and 9.1.2 and verified their SHA-512 integrity.
The framework changes package metadata, README and changelog only; its
compiled code, exports and base TypeScript config are byte-identical. Its
ZFB family peer floors advance to `^5.2.0`, already satisfied here.
History-server changes only package metadata and changelog. No consumer
API or configuration migration is required.

The starter is regenerated from `fixtures/engine-host`; its scoped
release-age exception follows the new framework pin. Historical release
notes and retired compatibility records remain unchanged.

### Verification

Node 24.19.0 / pnpm 11.5.2: install and frozen reinstall passed. `pnpm check`
passed (762 engine and 14 initializer tests plus package/type contracts),
and the doc check passed. Root unit tests passed 179 files / 1,645 tests.
Generated starter, token manifest, story registry and z-index checks passed.
Guarded root, demo and doc builds passed (89, 74 and 56 pages), as did all
three link checks, root HTML validation and all 83 Chromium tests. Independent
review found no actionable issue. Changed-file formatting and diff checks
passed. Hosted slow/packed-consumer checks remain for current-head CI.

The first resolver invocation used an unwritable default npm cache; the
process-local workspace cache resolved that environment failure. The first
pnpm template command tried an unwritable default store before install;
using the existing workspace store and rerunning the generator resolved it.
No source or test assertions were changed to address either environment error.

## ZFB 5.2.0 adoption — 2026-11-03

The workspace, foreign-consumer fixtures and generated starter move the ZFB
family from 5.1.5 to published stable 5.2.0. Engine and demo-ui peer floors
move to `^5.2.0`. zudo-doc/history-server remain at published 9.1.1; their
next dependency-adoption release is not published or substituted here.

### Upstream impact

Verified release tags `v5.1.5` (`526bcc552f04d21e8662f8df6c5eb5df0354238a`)
and `v5.2.0` (`0f17c8e947548b4c4a82ebce112bd5f026e1b21b`) against GitHub.
The npm metadata omits `gitHead`, so these are source references, not a
claim that the published tarballs are identical to the source tree.

- Published `@takazudo/zfb` differs only in package metadata, advancing its
  slugify and optional native binary family. Exports and Node requirements
  are unchanged.
- Published `@takazudo/zfb-runtime` changes router/prefetch output and source
  maps: native link/form intent, base-relative form actions, failed-prefetch
  retries and cancellation of obsolete navigation after native history
  traversal. Its exact ZFB peer moves together to 5.2.0. No consumer API or
  configuration migration was required.
- Published `@takazudo/zfb-md-wasm` keeps its exports and dependencies;
  version metadata, shipped-artifact receipt, README and WASM binaries
  change. The release changelog records no package-specific behavior change.

The starter is regenerated from `fixtures/engine-host`. Scoped release-age
exceptions track the new family. The 343-class Wind explanation fixture is
regenerated with the installed compiler; only compiler version and its
configuration fingerprint change, with identical candidates and outcomes.
The zudo-doc scaffold provenance stays at 9.1.1 in `ZUDO_DEPS_PINS.md`.

### Verification

Node 24.19.0 / pnpm 11.5.2: install and frozen reinstall passed. `pnpm check`
passed (762 engine tests and 14 initializer tests, package contracts and
root/demo/demo-ui type checks); `pnpm --filter @zudo-sg/doc check` passed.
Root unit suite passed 179 files / 1,645 tests. Peer-floor, generated
starter, token-manifest, story-registry and z-index drift checks passed.

Guarded root, documentation and demo builds passed with 89, 56 and 74
pages respectively. Internal link checks passed for their 88, 54 and 73
HTML files; root HTML validation passed. The root build reports the optional
`UI_TOKEN_GROUPS` guarded import warning and unset `siteUrl` warning.
Changed-file formatting and `git diff --check` passed. Independent diff
review found no actionable findings. The manager's focused Chromium run
passed all 18 root smoke, fragment-history and demo-transition tests. Its
first attempt failed at browser launch for all 18 because pinned Chromium
1248 was absent; installing that pinned browser resolved the environment
failure without source or assertion changes. Broad browser, slow,
packed-consumer and current-head CI suites remain unverified locally.

## zudo-doc 9.1.1 adopted — 2026-10-30

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` moved from 9.1.0
to 9.1.1.

### Upstream impact

- zudo-doc 9.1.1 fixes a 9.1.0 `categoryMatch` regression. A value owns `foo`,
  `foo/...` and the dash satellites `foo-*` again (not `foo2`), and the longest
  matching value wins. That restores the Claude tab for the generated
  `claude-md/` and `claude-skills/` trees. The header-nav values here and in
  `doc/` are whole top-level directories with no `-` satellites, so nothing
  here changes.
- history-server 9.1.1 has no changes beyond the version. The published
  `tsconfig.base.json` is unchanged. `create-zudo-doc` 9.1.1 moves only pins.
- Engine peer floor moves to `@takazudo/zudo-doc ^9.1.1`.

## zudo-doc 9.1.0 and zdtp 0.9.0 adopted — 2026-10-28

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` moved from 9.0.0
to 9.1.0. `@takazudo/zdtp` moved from 0.8.7 to 0.9.0 (#1034).

### Upstream impact

- zudo-doc 9.1.0 adds the sidebar branch-focus frame UI, fixes the
  page-loading scrim, and refreshes dependency ranges. HtmlPreview hover
  contrast is improved. Its `zdtp` peer now also accepts `^0.9.0`.
- `categoryMatch` now matches only the whole top-level slug segment. Every
  header-nav `categoryMatch` in `src/config/settings.ts` (`overview`,
  `architecture`, `components`) is already a whole segment, so nothing relied
  on prefix matching.
- history-server 9.1.0 has no changes. The published `tsconfig.base.json` is
  unchanged from 9.0.0. `create-zudo-doc` 9.1.0 changes only the
  `claudeSkillsWriting` template SKILL.md, which `doc/` does not use.
- Engine peer floor moves to `@takazudo/zudo-doc ^9.1.0`.
- zdtp 0.9.0 drops Preact (breaking upstream). The panel and the static
  dashboard render with zfb's zudo-react runtime; `TokenDashboard` is a
  zudo-react component and `@takazudo/zdtp/dashboard/client`'s
  `mountTokenDashboard` mounts through zudo-react, adds one
  `display: contents` wrapper and throws on a non-empty host. Its new optional
  peer is `@takazudo/zfb ^5.1.2`. The CHANGELOG calls the runtime a "bundled
  copy", but the dist bare-imports `@takazudo/zfb/zudo-react*`, so zdtp shares
  the host's zfb. It also fixes generic-tab undo leaving a stale `:root` value.

### Consumer-side follow-through (zdtp 0.9.0)

- All zdtp pins move to 0.9.0, the engine zdtp peer to `^0.9.0`, and the
  `create-zudo-sg` template release-age exemption to `@takazudo/zdtp@0.9.0`.
- The engine dashboard adapter calls `mountTokenDashboard` and returns the
  handle's `dispose()`; the lazy import boundary and the empty mount host in
  `token-dashboard-mount.tsx` are unchanged.
- REMOVE: `preact` from `packages/styleguide` `dependencies` — the adapter was
  its only import. The root lockfile now resolves neither `preact` nor
  `preact-render-to-string`, and no workspace manifest declares either.
- `verify:styleguide-install` replaces the shared-Preact and single-renderer
  proofs: the packed host has no `preact` in its graph or lockfile, zdtp, the
  engine and the host resolve one `@takazudo/zfb` (realpath), and a bundle
  probe of the adapter plus zdtp's client finds no Preact input.
- **Release required before the next `create-zudo-sg` release.** The
  published `@takazudo/zudo-sg@0.7.0` still declares zdtp `^0.8.7` and mounts
  the dashboard through Preact, so the template's `^0.7.0` engine pin must not
  ship alongside zdtp 0.9.0 until the engine is released with these peer and
  dependency changes (a breaking peer move, so 0.8.0). `verify:create-zudo-sg`
  installs the locally packed engine, so CI does not catch the gap.

## zudo-doc 9.0.0, ZFB family 5.1.5 and zdtp 0.8.7 adopted — 2026-10-27

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` moved from 8.1.0
to 9.0.0. `@takazudo/zfb`, `zfb-runtime` and `zfb-md-wasm` moved from 5.1.2 to
5.1.5, and `@takazudo/zdtp` from 0.8.6 to 0.8.7. mdx-formatter (1.3.0) and
zudo-design-token-lint (2.1.0) were already latest.

### Upstream impact

- zudo-doc 9.0.0's breaking change is the default theme pack: a site that
  omits `themePack` now gets **Graphite** instead of Classic. Sites that pass
  custom `colorSchemes` or set `colorMode: false` keep the previous look, and
  an explicit `themePack` always wins. The root site passes its own
  `colorSchemes`, so it would already stay on Classic; `src/config/settings.ts`
  now sets `themePack: "default"` explicitly so that choice no longer rides on
  the inference rule (and the route descriptor stays equal to the host
  settings).
  `doc/`, the three fixtures and the `create-zudo-sg` template omit
  `themePack` and take Graphite, which is also what a default
  `create-zudo-doc` 9.0.0 scaffold produces. To keep Classic there, set
  `themePack: "default"`. 9.0.0 also adds the Warm Mineral and Quiet Slate
  packs and tag-chip hooks, and requires history-server 9.x.
- zudo-doc 8.1.1–8.1.3 fix search-index/llms.txt prose, drop the spurious
  `UNRESOLVED_IMPORT` warnings for the optional `katex`/`diff` peers, and
  polish heading rules in nine non-default packs.
- zfb 5.1.3–5.1.5 rebuild the native engine and WASM binaries (5.1.5 builds
  against tokio 1.54.1, RUSTSEC-2026-0386). The JavaScript API is unchanged,
  and zudo-doc 9.0.0 requires `^5.1.5`, so both families move together.
- zdtp 0.8.7 adds a `@takazudo/zdtp/dashboard/client` mount API and fixes
  panel-close persistence and early-click replay. Nothing here adopts the new
  API yet.
- `create-zudo-doc` 9.0.0 changes no template file, only pins and the
  theme-pack default (see `ZUDO_DEPS_PINS.md`).

### Consumer-side follow-through

- All pins, the engine/demo-ui zfb peer floors (`^5.1.5`), the engine
  zudo-doc peer (`^9.0.0`) and zdtp peer (`^0.8.7`) and the `create-zudo-sg`
  template follow. Release-age exemptions pinned to a version move to
  `@5.1.5` / `@9.0.0` / `@0.8.7`.
- zudo-doc 8.1.1's math-off `katex-loader` stub plugin now appears in the root
  preset's plugin list; `root-zfb-config.test.ts` expects it.
- `authored-class-coverage.wind-explain.json` is regenerated. Only
  `compilerVersion` and the Wind config hash change; all 343 explanations
  are unchanged.
- The published `@takazudo/zudo-sg@0.6.0` still declares `^8.1.0`, so the
  new peers need a release before the template's `^0.6.0` engine pin
  resolves cleanly against zudo-doc 9.

## zudo-doc 8.1.0 and ZFB family 5.1.2 adopted — 2026-10-25

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` moved from 8.0.0
to 8.1.0. `@takazudo/zfb`, `zfb-runtime` and `zfb-md-wasm` moved from 5.0.1 to
5.1.2. zdtp (0.8.6), mdx-formatter (1.3.0) and zudo-design-token-lint (2.1.0)
were already latest (#1028).

### Upstream impact

- zudo-doc 8.1.0 requires zfb `^5.1.2`, so both families move together. It
  adds the opt-in `headerBrand` setting (unused here) and a
  `data-zd-site-name` hook on the home hero, fixes the scroll position after
  a dynamic page transition from a focused persisted link, and fixes the
  `SiteTreeNav` label gap. The scroll fix ships a new inline head script. This
  repo pins no CSP inline-script hashes, so nothing changes for it.
- zfb 5.1.0 adds an islands build guard: the build fails if an emitted islands
  chunk imports the islands entry. 5.1.1 fixes Windows hosts and symlinked
  project paths. 5.1.2 rebuilds the native engine and WASM binaries with no JS
  API change. In the zfb/zfb-runtime tarballs only versions change.
- `create-zudo-doc` 8.1.0 changes no template file, only pins (see
  `ZUDO_DEPS_PINS.md`).

### Consumer-side follow-through

- All pins, the engine/demo-ui zfb peer floors (`^5.1.2`), the engine zudo-doc
  peer (`^8.1.0`) and the `create-zudo-sg` template follow. Release-age
  exemptions pinned to a version move to `@5.1.2` / `@8.1.0`.
- `authored-class-coverage.wind-explain.json` is regenerated. Only
  `compilerVersion` 5.1.2 and the Wind config hash change. All 343
  explanations are unchanged.

## zudo-doc 8.0.0 and ZFB family 5.0.1 adopted; doc 6 lane retired — 2026-10-24

`@takazudo/zudo-doc` and `@takazudo/zudo-doc-history-server` moved from 7.0.0
to 8.0.0. `@takazudo/zfb`, `zfb-runtime` and `zfb-md-wasm` moved from 4.6.0 to
5.0.1. zdtp stays at 0.8.6. The intermediate pair (doc 7.1.0 + zfb 4.7.0) was
prepared first and then superseded in the same PR.

**The zudo-doc 6 / Node 22 window is retired** (ADR §13, 2026-10-24
amendment). zudo-doc 8 peers zfb `^5.0.1`, zfb 5 requires Node `>=24`, and
zudo-doc 6.2.0 only accepts zfb `^4.5.0`. The engine's zudo-doc peer is now
plain `^8.0.0`. The `DOC_PEER_WINDOW` checker branch,
`scripts/descriptor-host-compat-lane.mjs` and the PR Checks Node 22 re-run are
removed. `fixtures/descriptor-host` moves to doc 8 / zfb 5 / KaTeX 0.19.

### Upstream impact

- zudo-doc 7.1.0 fixes table-cell inline code wrapping (zudolab/zudo-doc#4594),
  so this repo's workaround in `doc/src/styles/global.css` is removed.
- zudo-doc 8.0.0 is breaking. It requires zfb `^5.0.1` and removes the 7.1.0
  `plugins/optional-peers` export, because zfb now handles rejection-handled
  optional imports itself. This repo never registered that plugin, and the
  preset no longer adds it. 8.0.0 also adds `siteTreeNavInitiallyCollapsed`,
  fixes prose spacing in tab panels and heading spacing in theme packs, drops
  the Node upper cap, and moves the MCP SDK to 1.32.2.
- zfb 4.7.0 and 5.x make Rolldown the page/SSR and island bundler (replacing
  esbuild), so island asset hashes change. zfb 5.0.1 fixes lazy island chunks
  that requested an unpublished `islands.js`, and raises `engines.node` to
  `>=24`. In the JS tarballs only versions change; zfb-md-wasm also rebuilds its
  WASM binaries.
- Rolldown nests zfb-md-wasm's `importGlue` default one AST level shallower than
  esbuild. The React descriptor contract now climbs past the arrow and parens to
  the binding instead of using a fixed `parent.parent.parent`.

### Unrelated CI drift fixed in the same PR

- DOMPurify 3.4.17 fixes GHSA-cg2g-xh64-v4q7 (critical), GHSA-mrv2-3pqr-j5jr
  (high) and GHSA-c6gr-qvv4-5v3f (low). These tripped the React descriptor
  install audit. The fixture pin, its `monaco-editor>dompurify` override and
  demo-ui's range move to 3.4.17.
- `@lezer/common` 1.5.4 was published, so the retained Lezer diagnostic now
  reads the shared common version from the clean control lock instead of
  pinning 1.5.3.
- zod 4.6.7 fixes GHSA-mrhx-c7xc-m3w5 (high, `<4.6.6`), which tripped the same
  install audit through zudo-doc's `zod` peer. The fixture's exact pin and the
  root, `apps/demo` and `doc` ranges move to 4.6.7.

### What changed in this repo

- All pins, the engine/demo-ui zfb peer floors (`^5.0.1`), the engine zudo-doc
  peer (`^8.0.0`) and the `create-zudo-sg` template follow. Release-age
  exemptions pinned to a version move to `@5.0.1` / `@8.0.0`.
- `authored-class-coverage.wind-explain.json` is regenerated: compiler 5.0.1
  and a new Wind config hash. The candidate set is unchanged (343 classes).
- The engine README install line and the version mentions in the docs, ADR,
  CLAUDE.md and tsconfig snapshot comments are updated.

### Verification

- `pnpm check` and `pnpm test:unit` (177 files, 1643 tests) pass.
- Root, demo and doc builds pass. The root build still emits 89 pages.
- Full e2e passes 83/83 with 5 workers and 0 retries, including the token
  round-trip from #1001.
- `check:create-template`, `verify:styleguide-install`,
  `verify:descriptor-host-install`, `verify:react-descriptor-host-install`,
  `verify:retained-lezer-lock` and `verify:create-zudo-sg` pass on packed
  tarballs.

## ZFB family 4.6.0 adopted — 2026-10-21

Only `@takazudo/zfb`, `@takazudo/zfb-runtime` and `@takazudo/zfb-md-wasm` moved
4.5.4 to 4.6.0. zudo-doc, history-server and zdtp were not touched; the
`fixtures/descriptor-host` zudo-doc 6.2.0 lane stays as the asserted doc 6 lane.

### Upstream impact 4.5.4 to 4.6.0

Release `v4.6.0` (`Takazudo/zudo-front-builder`, changelog
`docs/src/content/docs/changelog/zfb/v4.6.0.mdx`). Bug fixes and a security
update only:

- Island-free sites print the "skipping islands bundle" info line once per
  build again (twice since 4.5.4).
- pnpm store packages are staged into the build shadow only for importers
  reachable from a page, component, layout or other entry, so `scripts/`,
  `tests/` or `e2e/` imports no longer copy their dependency closures in.
- Windows: the SSR shadow parent and plugin virtual modules use the ordinary
  drive spelling instead of `\\?\` verbatim paths.
- Security: `rustls` 0.23.46, `rustls-webpki` 0.103.16 (RUSTSEC-2026-0382) and
  `webpki-roots` 1.0.10 (RUSTSEC-2026-0381) in the CLI's HTTPS client.
- Published JS: `zfb` and `zfb-runtime` tarballs differ only in
  `package.json` versions; `zfb-md-wasm` rebuilt its four WASM binaries (render
  entry 1 byte smaller gzipped). Exports, engines and peers unchanged.
- Consumer impact: none found beyond the Wind compiler identity change below.

### What changed in this repo

- All ZFB pins 4.6.0 and engine / demo-ui peers `^4.6.0`; the `create-zudo-sg`
  template follows (`pnpm check:create-template` clean).
- Version-specific release-age exemptions (root `zfb-slugify`, the six
  `@takazudo/zfb-*` entries in each fixture workspace) moved to `@4.6.0`.
- `authored-class-coverage.wind-explain.json` regenerated (compilerVersion
  4.6.0, new Wind config hash; candidate set unchanged, 343 classes explained)
  and the test's pinned compiler version updated.
- Version mentions in CLAUDE.md, the engine ADR, the engine README and
  `doc/CLAUDE.md` follow 4.6.0.

### Verification

`pnpm check`, `pnpm --filter @zudo-sg/doc check`, `pnpm check:create-template`,
root build (88 HTML routes), demo and doc builds, root unit tests (178 files,
1685 tests) and demo-ui tests (83 files, 603 tests) pass locally on Node 22;
CI covers the Node 24 lanes, e2e and `verify:styleguide-install`.

## ZFB family 4.5.4 adopted — 2026-10-20

Only `@takazudo/zfb`, `@takazudo/zfb-runtime` and `@takazudo/zfb-md-wasm` moved
4.5.3 to 4.5.4. zudo-doc, history-server and zdtp were not touched; the
`fixtures/descriptor-host` zudo-doc 6.2.0 lane stays as the asserted doc 6 lane.

### Upstream impact 4.5.3 to 4.5.4

Release `v4.5.4` (2026-10-20, `Takazudo/zudo-front-builder`, tag commit
`ea90fe1245602079c3be086c4517f38368b32321`).

- `zfb`: islands bug fixes only. The islands build identity is now derived from
  esbuild's resolved browser graph, so unrelated edits no longer change shipped
  islands JavaScript, and identity computation no longer fails through a symlink
  alias. Island builds and `zfb dev` ticks may take slightly longer. The
  published tarball differs only in `package.json`: version, exact-pinned
  `zfb-slugify` and the five native optional packages, all 4.5.4. Exports,
  engines and peers unchanged.
- `zfb-runtime`, `zfb-md-wasm`: no package-specific changes; the four WASM
  binaries and `dist/shipped-artifacts.json` were rebuilt.
- Consumer impact: none found beyond the Wind compiler identity change below.

### What changed in this repo

- All ZFB pins 4.5.4 and engine / demo-ui peers `^4.5.4`; the
  `create-zudo-sg` template regenerated with `pnpm sync:create-template`.
- Version-specific release-age exemptions (root `zfb-slugify`, the six
  `@takazudo/zfb-*` entries in each fixture workspace) moved to `@4.5.4`.
- `authored-class-coverage.wind-explain.json` regenerated (compilerVersion
  4.5.4; candidate set unchanged, 343 classes explained) and the test's pinned
  compiler version updated.
- Version mentions in CLAUDE.md, the engine ADR, the engine README and
  `doc/CLAUDE.md` follow 4.5.4.

### Verification

`pnpm check`, `pnpm --filter @zudo-sg/doc check`, `pnpm check:create-template`,
root build (88 HTML routes), demo and doc builds, unit tests (178 files, 1685
tests) and demo-ui tests (83 files, 603 tests) pass. Every `b4push` step
passes; the Playwright e2e suite (83 tests) passed against a stand-in Chromium
because the container lacked the pinned headless-shell build.
`verify:styleguide-install` fails its `--early-click` token-panel scenario on
both this change and the untouched 4.5.3 parent in the same container, so it is
not caused by this bump; CI is the judge for it.

## ZFB family 4.5.3 adopted; doc 7 left to the next topic — 2026-10-19, #1018

Wave 1 of the doc 7 maintenance epic (#1017): baseline recorded, then only
`@takazudo/zfb`, `@takazudo/zfb-runtime` and `@takazudo/zfb-md-wasm` moved
4.5.2 to 4.5.3. zudo-doc / history-server were deliberately not touched.

### Baseline (before any edit)

- Parent SHA `72c5854d19423ce226172ea295e14d6f00919fbd`; Node v24.14.0, pnpm 11.5.2.
- Resolver/procedure revision: `claude-settings` skills/dev-bump-zudo-deps at
  `8d461b13319ac21ff0cfc01ad1b70723df125359`.
- Resolver inventory over 12 manifests: 34 bump rows (25 ZFB-family 4.5.2 to 4.5.3,
  9 zudo-doc / history-server 6.2.0 to 7.0.0), 10 up-to-date rows (mdx-formatter 1.3.0,
  zdtp 0.8.6 x7, design-token-lint 2.1.0, template `@takazudo/zudo-sg` ^0.5.5), 5 `skip`
  rows (`@takazudo/zudo-sg` as `workspace:*` x2 and `file:.tarball/zudo-sg-engine.tgz`
  x3), 0 tag rows, 0 errors, no channel warnings.
- Checks on the untouched parent all passed: `pnpm check:peer-floors`, `pnpm check`,
  `pnpm --filter @zudo-sg/doc check`, `pnpm check:create-template`.

### Upstream impact 4.5.2 to 4.5.3

Release `v4.5.3` (2026-10-16, `Takazudo/zudo-front-builder`, tag commit
`d70dd6d94ab1b89a65fee9ed7727747d1de860f2`; 4.5.2 is `57f625a2e3fc4bf69eb526c7bb8ef2103d4669d6`).

- `zfb`: bug fixes only (MDX multiline-expression whitespace, `x<1.5` in embedded
  strings, passthrough destination write error restored, Windows junction/tsc
  launcher/path fixes). Published tarball differs only in `package.json`: version
  and the exact-pinned `zfb-slugify` plus five native optional packages, all 4.5.3.
  Exports, engines (node >=22, pnpm >=10) and peers unchanged.
- `zfb-runtime`: no package-specific changes; peer `@takazudo/zfb` is exactly 4.5.3.
- `zfb-md-wasm`: all four WASM binaries were rebuilt; `dist/shipped-artifacts.json`
  digests and byte sizes changed for all four entries (main sha256 013ea4b3...,
  highlight 8b46fcfc..., render b7ca7fa8..., parse d090cb51...). Exports and engines (node >=20) unchanged.
- Consumer impact: none found beyond the Wind compiler identity change below.

### What changed in this repo

- All ZFB pins 4.5.3 and engine / demo-ui peers `^4.5.3`; owner direct copies equal
  the root pin; `packages/create-zudo-sg/templates/default` regenerated with
  `pnpm sync:create-template` (not hand-edited).
- Version-specific release-age exemptions `@takazudo/zfb-slugify@4.5.2` (root) and the
  six `@takazudo/zfb-*@4.5.2` entries in each of the three fixture workspaces were
  moved to `@4.5.3`, matching the installed metadata. The unversioned `zfb`, `runtime`,
  `md-wasm` and root native-package exemptions are unchanged; no broad bypass added.
- The Wind compiler identity changed, so `authored-class-coverage.wind-explain.json`
  was regenerated by `packages/demo-ui/scripts/refresh-authored-class-coverage.ts`
  (compilerVersion 4.5.3, new `windConfigSha256`; candidate set unchanged, 343
  classes explained) and the test's pinned compiler version was updated.
- Version mentions in CLAUDE.md, the engine ADR, the engine README and
  `doc/CLAUDE.md` follow 4.5.3.

### Verification

After the change: frozen install clean; `pnpm build:styleguide`,
`pnpm check:peer-floors`, `pnpm check`, `pnpm --filter @zudo-sg/doc check`,
`pnpm check:create-template` pass; demo-ui story tests (4 files, 304 tests) pass. The
resolver shows no remaining ZFB bump rows. e2e, `b4push` and `verify:*` packed-consumer
scripts are left to the central pass.

### zudo-doc 7.0.0 adopted behind a `^6.2.0 || ^7.0.0` engine peer — #1019

Wave 2 of #1017. Applied with
`resolve-bumps.mjs @takazudo/zudo-doc @takazudo/zudo-doc-history-server --write`.
Then `fixtures/descriptor-host` was reverted by hand, and the template's direct
edit was replaced by `pnpm sync:create-template`.

- **Moved to 7.0.0:** zudo-doc in root, `doc/`, `fixtures/engine-host`,
  `fixtures/react-descriptor-host` and the engine devDependency.
  History-server moved to 7.0.0 in root, its only consumer. The template follows
  via sync.
- **Engine peer** `@takazudo/zudo-doc` is `^6.2.0 || ^7.0.0`. There is no
  `peerDependenciesMeta`, so nothing optional changed. `check:peer-floors` accepts this
  exact form only for `packages/styleguide` → zudo-doc. The retained floor is
  the `DOC_PEER_WINDOW` constant. The newest alternative must be `^<root pin>`.
  Unit tests cover wrong package, wrong owner, wrong retained floor, stale
  newest floor, reversed order, 3+ alternatives and malformed/whitespace forms.
  The resolver now reports this peer as a `skip` row, because it does not
  rewrite `||` ranges.
- **Doc 6 lane:** `fixtures/descriptor-host` stays on zudo-doc 6.2.0 + KaTeX
  `^0.16.38`. `scripts/descriptor-host-compat-lane.mjs` asserts it in a unit
  test, and `verify:descriptor-host-install` checks both the manifest and the
  installed versions. The final resolver dry-run has exactly one bump row:
  that intentional exception.
- **KaTeX** 0.16 → 0.19.0 (newest satisfying `^0.18.2 || ^0.19.0`, published
  2026-10-01): root/doc/engine-host `^0.19.0`, React fixture exact `0.19.0`.
  The root `.katex .base` color override now targets KaTeX 0.19's
  `.katex-base`. Math is disabled, so this has no visible effect.
- **Node:** engine-host (→ template), react-descriptor-host and `doc/` declare
  `>=24 <25`. The `create-zudo-sg` CLI keeps `>=22`. Its `--help` exits 0 and
  its 14 tests pass under Node 22.23.3.
- **Release-age exemptions:** no edit was needed. Root and the three fixture
  workspaces exempt `@takazudo/zudo-doc` by name, root also exempts
  history-server by name, and doc 7 adds no new first-party dependency. The
  template's derived list moves to `@takazudo/zudo-doc@7.0.0`.
- **Scaffold / TS base:** `create-zudo-doc` 6.2.0 → 7.0.0 templates are
  byte-identical. Scaffold-logic deltas are recorded in `ZUDO_DEPS_PINS.md`,
  and the pins advance to `v7.0.0`. The published `tsconfig.base.json` blob
  `f052aeb` is unchanged, so only the snapshot comments move.
- **Host behaviour:** root `src/styles/global.css` carried a copy of doc 6's
  view-transition chrome block. It was loaded after `features.css` and
  overrode doc 7's sidebar category animation, one-sided stationary header and
  `.sr-only` sidebar exclusion, so it was removed. No host overrides the
  page-loading overlay, and the `overflow-wrap` change needs no host edit.
  `doc/`, the fixtures and `apps/demo` (its own router) carry no such copy.
  Wave 3 browser checks should cover: sidebar/header stability across
  same-category and cross-category navigation, the loading overlay leaving the
  header and sidebar undimmed, and narrow-width prose wrapping.
- **No release:** engine and initializer versions are unchanged. The template
  still depends on published `@takazudo/zudo-sg` `^0.5.5`, whose `^6.2.0`
  peer rejects doc 7. A newly generated project resolves only once a release
  with the window is published.

Verification on Node 24.14.0 / pnpm 11.5.2: frozen install clean.
`pnpm check:peer-floors`, `pnpm check` (engine 760 tests), `pnpm test:unit`
(178 files, 1684 tests), `pnpm --filter @zudo-sg/doc check`,
`pnpm build:styleguide`, `pnpm check:create-template` pass. `pnpm build`
emits 89 pages. `pnpm --filter @zudo-sg/doc build` emits 51 pages. Strict-peer
installs (`--strict-peer-dependencies --ignore-scripts`) of the three fixture
manifests against a packed current engine all succeed: descriptor-host
resolves zudo-doc 6.2.0 + KaTeX 0.16.47, and engine-host and the React fixture
resolve 7.0.0 + 0.19.0. The negative control, the engine-host manifest against
published `@takazudo/zudo-sg@0.5.5`, fails with an unmet
`@takazudo/zudo-doc` peer. The scratch was deleted. e2e, `b4push`, `verify:*`
and the Node 22 descriptor-host run are left to Wave 3 (#1020).

### Central verification of the merged tuple — #1020

The final tuple is ZFB/runtime/MD WASM 4.5.3 and zudo-doc/history-server 7.0.0
(engine peer `^6.2.0 || ^7.0.0`). zdtp stays at 0.8.6, the newest published
version: upstream Takazudo/zudo-design-token-panel#1046 is closed but not yet
released. KaTeX is 0.19.0 where doc 7 is installed, and 0.16.x in the
descriptor-host doc 6 lane.

Ran serially through heavy-guard on Node 24.14.0, at the merged base:

- `pnpm b4push` with HTML, E2E and doc enabled: all 12 steps pass (only the
  operator manual smoke was skipped). Playwright: **83 passed, 0 failed**,
  which matches or improves on the baseline. The zdtp preview-panel Close
  race did not fire in this run; the limitation is unchanged, not fixed.
- `verify:styleguide-install`, `verify:descriptor-host-install` (doc 6.2.0 +
  KaTeX 0.16.47 compat lane, with an assertion), `verify:react-descriptor-host-install`,
  `verify:retained-lezer-lock` and `verify:create-zudo-sg`: all pass.
  Retained-lock behaves as on the baseline: the seeded split survives frozen
  and normal installs, consumer dedupe recovers it, and #963 stays an open
  compatibility obligation.
- Doc 6 lane on **Node 22.23.3**: `scripts/verify-descriptor-host-install.mjs`
  passes. The packed engine installs and builds outside the workspace under
  base `/styleguide/`.

Browser parity on both hosts (a disposable Playwright agent at 390–1280px;
zero console, page and request errors):

- Client-router navigation keeps the header unanimated. The sidebar stays
  `stationary` within a category and fades across categories.
- The loading overlay sits at x ≥ 256 and y ≥ 56, so it never dims the header
  or sidebar.
- Back/Forward, the appearance toggle and persistence, and the sidebar
  filter, collapse, resizer and toggle all behave correctly.
- The engine routes `/components`, a detail page, `/components/preview` and
  `/tokens` render.
- No page-level horizontal scroll at 390px.

**Regression found and fixed:** doc 7's `overflow-wrap: anywhere` on inline
code collapsed table columns at 390px and split cell code mid-word (`slu|g`,
`st|ri|ng`). Both hosts now set `td code, th code { overflow-wrap: break-word }`.
A re-check shows no between-letter breaks, and wide tables scroll inside their
wrappers. This was reported upstream as zudolab/zudo-doc#4594; drop the
override once that ships.

**Remaining gates:** an engine/initializer release is needed before published
consumers (and new scaffolds) can take doc 7. That is a separate
`l-make-release` round; nothing was tagged or published here.

## ZFB 4.5.2 adopted; doc 7 and panel remedy held — 2026-10-15, #1009

Continued the inspected maintenance commit
`84204c873424365cd6d8f74ce3aa0f37cf3c05e4` in an isolated local checkout;
main remains `38be876104e4362379bdda112df0cb0020e83498`. The user subsequently
authorized commit, push, PR creation and its existing automatic preview
deployment. Release, publication and production integration remain excluded.
Public maintenance skill/resolver revision:
`Takazudo/claude-settings@27b340cdcb110ef699dc7dc8c175e68839eb7187`.
Verification uses Node 24.19.0 and repository-pinned pnpm 11.5.2.

The resolver scanned all 12 manifests: 34 candidate bumps, 10 current rows,
five non-registry skips, no tags/errors/channel warnings. Applied the 25
ZFB-family rows, preserving exact/caret styles, stable channels, local engine
versions, workspace links and fixture tarball contracts. Nine doc/history
rows remain deliberately held; the final scan has 35 current rows.

| Package | Maintenance input | Selected | Published latest |
| --- | --- | --- | --- |
| ZFB / runtime / MD WASM | 4.5.0 | 4.5.2 | 4.5.2 |
| zudo-doc / history-server | 6.2.0 | 6.2.0 | 7.0.0 |
| zdtp | 0.8.6 | 0.8.6 | 0.8.6 |
| mdx-formatter / design-token-lint | 1.3.0 / 2.1.0 | unchanged | unchanged |

### Published artifact assessment and preserved contracts

Compared old/new npm tarballs, exports, engines and peers. Verified ZFB release
refs `dcf1e9235882e365a63cee9d551c58c9f0c19107` and
`57f625a2e3fc4bf69eb526c7bb8ef2103d4669d6`; family npm metadata has no
`gitHead`. Source release notes and published binaries/WASM describe live
`public/assets/` serving, ready-banner ordering, compact MDX table fixes,
and symlink-aware Wind diagnostics. ZFB/runtime JavaScript payloads are
unchanged apart from package metadata; public exports and Node 22 support
remain. Runtime's exact ZFB peer moves with the family. All four published
WASM sizes/SHA-256 digests match `shipped-artifacts.json`.

Published zudo-doc 7.0.0 explicitly requires Node `>=24 <25` and KaTeX
`^0.18.2 || ^0.19.0`, whereas this task preserves Node 22 consumers and
existing third-party contracts. Holding doc/history at 6.2.0 is intentional;
this is not an all-latest claim. Adoption of 7 needs an explicitly scoped
runtime/peer migration. Exports are unchanged. The published 7.0.0 doc base
snapshot and all 29 create-zudo-doc templates are byte-identical to 6.2.0.
Reviewed all three provenance entries without falsely advancing their pins;
see `ZUDO_DEPS_PINS.md`. Local TS7/TS6 aliases, TS5.9 consumers, scaffold
customizations, optional features and disabled locales remain intact.

Only the shared `pnpm-lock.yaml` changes. Deployment-tool and negative-control
graphs are unchanged. First-party peer floors and exact release-age exemptions
follow 4.5.2. After a forced engine build, the starter was regenerated from
engine-host and installed ZFB metadata. Wind evidence was regenerated twice:
343 candidates/explanations are unchanged; only compiler identity and its
configuration fingerprint change. The compiler-version assertion advances
without reducing coverage. Preact stays owned by the widget/engine adapter;
the packed module proof confirms one Preact resolution.

### Published SG consumers confirm the Doc 7 hold

Consolidated the published-consumer evidence in
[#1009's follow-up](https://github.com/Takazudo/zudo-sg/issues/1009#issuecomment-6196879481).
Registry recheck confirms published `@takazudo/zudo-sg@0.5.4` still requires
zudo-doc `^6.1.1`. Two isolated consumers use the real engine-host manifest
with its tarball reference replaced by published SG 0.5.4. On Node 24.19.0,
`pnpm install --strict-peer-dependencies --ignore-scripts` accepts ZFB 4.5.2,
Doc 6.2.0 and KaTeX 0.16.x. With Doc 7.0.0 and its compatible KaTeX 0.19.x,
the same command fails specifically on SG's Doc `^6.1.1` peer. Lifecycle
scripts were intentionally disabled for this resolution proof; it is not a
Doc 7 build/browser pass. This agrees with the separately reported successful
Pinsel upgrade to ZFB 4.5.2 / Doc 6.2.0.

The appropriate peer in this change remains `^6.2.0`, matching the validated
root pin and ADR §13. Widening it to `^6.2.0 || ^7.0.0` would contradict the
existing single-floor contract; replacing it with `^7.0.0` would require moving
the root/fixtures and dropping their preserved Node 22 support. Neither change
is justified by a successful Doc 6 consumer or byte-identical templates. No
peer gate or runtime contract is weakened to make latest install.

A future Doc 7 adoption needs a scoped Node 24/KaTeX migration, actual packed
Doc 7 host/build/browser verification and a compatible SG peer change. A
**subsequent published SG release** carrying that verified peer is required
before downstream registry consumers such as Pinsel can adopt Doc 7. Merging
source alone cannot change SG 0.5.4's published peer. This PR does not bump
release versions, tag or publish, and does not claim Doc 7 compatibility.

### Both original browser problems remain

Registry metadata still reports zdtp 0.8.6 (modified
2026-10-10T07:39:54.993Z). Upstream #1046 is closed after source integration,
but that is not a published remedy. Against the actual installed package,
the standalone deterministic UI-Close arm and the built host's persisted-state
reload/Open/UI-Close arm both reproduce populated at 248 ms -> empty with
stored open intent -> reopened after 250 ms recovery. Public `handle.close()`
stays closed; the genuine dead-open-root control recovers. No package-source
patch, runtime substitution, recovery delay change or consumer workaround was
introduced.

The unchanged packed module verifier again fails at seedless dev Counter with
a console 404 after its static/scenario browser stages pass. The identical
verifier on untouched main reproduces the same failure. This is the previously
reported implicit-favicon baseline; neither update claims to fix it. The
verifier stops there, so its later dev CSS-edit stages are not passed.

Pinned Playwright Chromium 1248 / Chrome 156.0.8078.4 download returns HTTP
403 `Domain forbidden`, including escalation. Browser diagnostics use system
Chromium 154.0.8037.57 explicitly. They do not replace the pinned-browser CI
gate or prove the timing race fixed. Non-TTY manual smoke is not a pass.

### Verification and hold decision

Clean/frozen shared-workspace install and generated-starter frozen install pass.
Peer floors, workspace/doc type checks, codegen, template consistency, package
shape/Wind checks, token lint, formatting, root/demo/doc builds and links,
and root/doc HTML validation pass. Units: 177 root files / 1,643 tests;
56 engine files / 760 tests; two initializer files / 14 tests.

`pnpm b4push` fails only its pinned-browser step: all 83 cases stop at missing
Chromium launch, not assertion results. The non-interactive manual step skips.
Two separate unchanged full selections on system Chromium pass 83/83:
default two workers, then the historical five-worker load with zero retries.
These passing schedules do not supersede the deterministic reopened-panel
failure or the earlier 82/1 result. Doc appearance, real sidebar filtering and
clearing, collapse/expand, navigation, Back/Forward and reload checks have zero
console/page/request errors.

Packed vanilla descriptor, React descriptor (both bases, real workers and
lifecycle), initializer and retained-Lezer diagnostic pass. The latter proves
reproduction and consumer dedupe recovery, not a remedy for #963. Module-mode
verification fails at the baseline seedless Counter 404 on both candidate and
untouched main. No test, timeout, retry policy or error filter was weakened.

HOLD: npm must publish the panel remedy before #1046 can be considered fixed
for this consumer. The seedless Counter baseline and authoritative pinned-browser
checks remain unresolved. Doc 7 is a separate Node 24/KaTeX migration decision.
A draft PR is authorized for review; no current-head CI pass or merge approval
is claimed. Refreshed workflows deploy previews on main-targeting PR
opened/synchronize/reopened events (including drafts), now explicitly approved.
All three production sites deploy on main pushes; production integration, tags,
releases and package publication remain outside this approval.
#1009 stays open; #963/#1001/#997 are unchanged.

## zudo-doc 6.2.0 / zfb 4.5.0 — 2026-10-14, #1009

Based on main `38be876104e4362379bdda112df0cb0020e83498`, using Node
**24.19.0** and repository-pinned pnpm **11.5.2**. The public maintenance
procedure/resolver was retrieved together at `Takazudo/claude-settings`
`f957ad2c293c297bdd8cfefd244f9c5ecf8ca4cb` and invoked from this checkout.
The read-only plan scanned all **12** real manifests: **34 bumps**, **10
up-to-date**, **5 non-registry skips**, **0 tags/errors/channel warnings**.
The initial npm lookups failed because the default cache path was unavailable;
using a session scratch cache restored normal registry resolution.

| Package | Actual installed old → selected published stable |
| --- | --- |
| `@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` | **4.4.0 → 4.5.0** |
| `@takazudo/zudo-doc`, `@takazudo/zudo-doc-history-server` | **6.1.1 → 6.2.0** |
| `create-zudo-doc` reference | **6.1.1 → 6.2.0** |
| `@takazudo/zdtp` | **0.8.6**, unchanged |
| `@takazudo/mdx-formatter`, `@takazudo/zudo-design-token-lint` | **1.3.0 / 2.1.0**, unchanged |

Exact/caret styles and stable channels are preserved. The five skips are the
root/demo-ui `workspace:*` engine dependencies and the three fixture tarball
references. The generated engine pin remains derived from local engine
**0.5.4**; initializer **0.2.3** is unchanged. Engine/demo-ui peer floors are
exactly the corresponding root pin with a caret. Optional peer metadata and
the peer-floor validator are unchanged. History-server remains a root direct
consumer only; no optional feature or dependency was added to doc.

### Published impact and scaffold reconciliation

Version-specific npm metadata and old/new published tarballs were inspected.
ZFB-family npm metadata has no gitHead; matching release tags verify commits
`29377d1c0bfd607dea6d654557e46ff7bf536b2e` (4.4.0) and
`dcf1e9235882e365a63cee9d551c58c9f0c19107` (4.5.0). Doc, history-server
and initializer release tags verify `e37130018ee2ca0bf71e39a639e328a9621d4659`
and `6542b8300f4a554247563a3bac53e415a63ded51`; create-zudo-doc's npm
gitHead agrees. Tags establish source references, not byte equality between
source trees and published build output. No unpublished artifacts were used.

ZFB adds opt-in CSS compiler and ErrorBoundary APIs and corrects sibling radio
reset behavior. Existing exports and Node 22 support remain. Runtime fixes
same-path query Back/Forward ownership without a public API change. MD WASM
has no package-specific code/API change; its release-version bytes change.
zudo-doc raises all ZFB-family peers to `^4.5.0`, removes baseUrl, fixes
sidebar scroll/history and appearance behavior, adds optional scopeRoot, and
updates its Mermaid CDN URL. History-server's executable surface is unchanged.
The existing CSS CLI integration and JSX/runtime imports stay in place.

All **29** create-zudo-doc templates were compared. Only base tsconfig changes:
remove baseUrl and make the alias explicitly relative. Owned root/doc/React
snapshots already do this; options and boundaries are unchanged, with current
provenance comments. The new base blob is
`f052aebac2b57fd447455490f6d2122a0ba372e4`. The three pins-file entries were
reconciled: setup/skill templates are byte-identical; customized guidance,
doc-wisdom naming, disabled locales, safe symlinks, site settings, validators,
deployment configuration, deletion ledger and strict CSS imports remain.
MCP-only scaffold adapter/Wrangler changes do not apply. Compiler aliases stay
TypeScript 7 native / TypeScript 6 API; engine-host, descriptor-host and the
starter retain TypeScript 5.9.

Only the shared **pnpm-lock.yaml** changed (**471** resolution records).
Deployment tooling and retained negative controls are unchanged. Root/fixture
version-specific slugify/native exemptions follow 4.5.0. The starter generator
now includes installed ZFB's first-party regular dependencies, fixing its
missing slugify exemption; it retains exact-version validation and excludes
third-party dependencies. The foreign initializer proof validates all **12**
exact exemptions. The template was regenerated from engine-host, never hand-edited.
Forced engine build and actual Wind refresh retain **343** candidates and every
explanation; only compiler identity/provenance changes. Repeated refresh is
byte-identical. The coverage assertion follows the actual 4.5.0 compiler.

### Actual checks and remaining delivery gates

Baseline and final frozen installs pass. A clean checkout with the final
manifests/shared lock also installs frozen. Generated starter clean/frozen
installation passes. Root/doc types, peer floors, codegen, Wind/package shape,
template sync, token lint, format, root/demo/doc builds and links, and root HTML
validation pass. Final units: **177 files / 1,643 tests**; engine check:
**56 files / 760 tests**; initializer: **2 files / 14 tests**.

Packed descriptor, React descriptor (both bases, real workers/lifecycle),
initializer and retained-Lezer diagnostic pass. The latter still proves
reproduction/recovery, not a package-side fix for #963. Module-mode proof passes
static scenarios and panel/browser checks but fails its seedless dev Counter
probe on an implicit favicon 404 with system Chromium. The same command on
untouched main reproduces the identical failure. No assertion, error filter or fixture
favicon workaround was added.

Pinned Chromium download is blocked by destination policy, including escalation.
Local browser evidence uses system Chromium **154.0.8037.57**, with unchanged
suite assertions and no retries. The updated full suite reports **82 passed /
1 failed**: the token-dashboard persisted preview-panel test finds the panel
still visible after Close following reload. The exact case passes in isolation
on both base and updated code; untouched main's full suite passes **83/83**.
The initial report left the cause unresolved; follow-up diagnosis below
establishes an existing upstream race. The current-head browser gate remains
failed.
The first b4push also caught the obsolete compiler-version assertion, now fixed;
its original browser launch failures and non-TTY manual-smoke skip are not
browser passes. Required pinned-browser CI and the unfixed close failure
remain delivery gates. #963, #1001 and #997 stay outside this task.

### Close failure diagnosis — 2026-10-14 follow-up

The original full-run trace is retained. UI Close empties the panel root, then
it repopulates about 40 ms later; this was a reopen, not a missed click.
Matched instrumentation of 12 ordinary reload/edit/close sequences per tuple
did not reproduce the narrow timing window, so those passes are not used to
replace the failed full-suite result.

A standalone app installed published `@takazudo/zdtp@0.8.6` and
`preact@10.29.8`, bundled with esbuild 0.28.2, reproduces without ZFB,
zudo-doc or consumer code. A natural-time Close at 248 ms after Open
reproduced; clock-controlled scheduling reproduces the same transition
deterministically. At 248 ms UI Close changes children from 1 to 0 while
`-open` / `:visible` still contain `1`. The 250 ms open-recovery timer
interprets that intentional empty root as dead and remounts from stale stored
intent before the passive persistence effect clears it. The final state is
children 1 / open 1 / visible 1. Public `handle.close()` is the control: it
cancels recovery and clears intent synchronously, and remains 0 / null / 0.
No dependency source or Preact implementation was patched.

The same clock-controlled persisted-state reload/Open/UI-Close sequence
reproduces on both main's zfb 4.4.0/doc 6.1.1 tuple and the candidate's
4.5.0/6.2.0 tuple. The unchanged zdtp 0.8.6 dependency owns the defect; the
83/83 baseline full run simply missed its timing window. The exact natural
wall-time window depends on frame/effect scheduling.

Independent read-only review confirmed the diagnosis and control. After
duplicate/state checks against closed upstream #986, #1000 and #159, the
distinct race was reported as
[Takazudo/zudo-design-token-panel#1046](https://github.com/Takazudo/zudo-design-token-panel/issues/1046)
with the minimal public app, deterministic browser sequence, source permalinks
at release tag `183daa8edd4c460126763e9a7b6a45a6c7684e93`, and state
evidence. It remains open. No consumer workaround, speculative override,
assertion relaxation or passing full-suite retry was introduced. Browser
parity remains held for a published upstream remedy and unchanged verification.

Focused browser checks on root and doc pass appearance selection, sidebar
filtering, collapse/Restore, soft navigation, Back/Forward and reload with zero
console/page/request failures. A separate scope probe confirms Broaden reaches
the same forest as baseline.

Independent read-only review approved the dependency/contracts and the starter
fix/provenance. PR creation and merge remain held: same-repository PRs to main
(including drafts) automatically deploy previews, and merging deploys all three
production sites. Explicit deployment authorization and actual current-head CI,
required approvals and policy are still required. No PR CI pass is claimed.

## zfb 4.4.0 — 2026-10-13

Selected published tuple, rechecked against npm latest on 2026-10-13. The only
registry movement is the zfb family **4.3.3 → 4.4.0**. `@takazudo/zudo-doc`,
`@takazudo/zudo-doc-history-server`, `@takazudo/zdtp`, `@takazudo/mdx-formatter`,
`@takazudo/zudo-design-token-lint`, published `@takazudo/zudo-sg`, and
`create-zudo-doc` stay at the versions recorded below. No newer stable
correction was present. The resolver reported 25 bumps, 19 up-to-date rows,
5 non-registry skips (`workspace:*` and fixture `file:.tarball`), and 0 errors
across 12 manifests. That scan matches the checkout inventory: no nested git
checkout and no symlinked package manifest.

| Package | Installed |
| --- | --- |
| `@takazudo/zudo-doc` | **6.1.1** |
| `@takazudo/zudo-doc-history-server` | **6.1.1** (root only; `doc/` does not consume it) |
| `@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` | **4.4.0** |
| `@takazudo/zdtp` | **0.8.6** |

Engine and demo-ui peer floors for zfb are `^4.4.0`. zudo-doc stays `^6.1.1`
and zdtp stays `^0.8.6`. Direct copies stay exact `4.4.0`. Published
`zfb-runtime@4.4.0` peers exact `zfb@4.4.0`. Published zudo-doc 6.1.1 still
peers zfb `^4.3.3`, which accepts 4.4.0. The workspace zod range is unchanged.
`tools/deploy` has no first-party dependency and its lockfile is unchanged.
Engine workspace references and fixture `file:.tarball` references are unchanged.
The starter still depends on `@takazudo/zudo-sg ^0.5.3`; this round does not
release the engine or the initializer.

Installed `@takazudo/zfb@4.4.0` depends on `@takazudo/zfb-slugify@4.4.0` and
optional native packages `@takazudo/zfb-darwin-arm64`,
`@takazudo/zfb-darwin-x64`, `@takazudo/zfb-linux-arm64-gnu`,
`@takazudo/zfb-linux-x64-gnu`, and `@takazudo/zfb-win32-x64-msvc`, each
`4.4.0`. Root release-age exclusions stay name-scoped except version-specific
slugify `4.4.0`. The three foreign fixtures keep version-specific native and
slugify exclusions, now at `4.4.0`. The React fixture keeps
`monaco-editor>dompurify: 3.4.16`.

`pnpm install` on pnpm **11.5.2** rewrote the shared root lockfile only.
Resolved `@takazudo/zfb*@4.3.3` entries are gone. The lock still records
zudo-doc 6.1.1's published peer range `^4.3.3`. `doc/` has no independent
lockfile.

Upstream release `v4.4.0` is commit `29377d1c0bfd607dea6d654557e46ff7bf536b2e`
(previous `v4.3.3` commit `badb68360ed8d28e807f0d3770709da9e9b49529`).
Runtime impact adopted here is the client-router fragment history fix:
A → browser-created A#fragment → soft navigation to B → Back restores A and
the fragment, and Forward is reported as `forward`. YAML frontmatter changes
are limited to explicit-tag handling and alias depth; no previously accepted
frontmatter changes value. md-wasm has no JavaScript export change. The root,
demo, and doc content builds are the check for those parser differences.

`pnpm build:styleguide` was forced after install. The real Wind refresh at
zfb **4.4.0** kept **343** candidates, the candidate-set hash, and the
explanation payload. `compilerVersion` is `4.4.0`. `windConfigSha256` changed
because compiler identity is part of the provenance document
(`fbb4e3253fc55c6b393f46f71082570a1a2dd9a49b20fd95f1246c8904739707` →
`c2e67397f4e5dd8123a97ef4a6d6ffed25b8241f09a4fd906a14123ec7087c2f`). A second
refresh wrote identical bytes.

Installed `@takazudo/zudo-doc@6.1.1` `tsconfig.base.json` git blob is still
`6c863a3ae09e10c187742b8f1461f061ce789adb` and still contains `baseUrl`.
Owned TypeScript snapshots were not changed. The three `create-zudo-doc`
pin entries stay at published 6.1.1; no scaffold resync was required.

## zudo-doc 6.1.1 / zfb 4.3.3 — 2026-10-13, #1000

Selected published tuple, rechecked against npm latest on 2026-10-13. No newer
stable correction was present. `@takazudo/zdtp` stays **0.8.6**.

| Package | Installed |
| --- | --- |
| `@takazudo/zudo-doc` | **6.1.1** |
| `@takazudo/zudo-doc-history-server` | **6.1.1** (root only; `doc/` does not consume it) |
| `@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` | **4.3.3** |
| `@takazudo/zdtp` | **0.8.6** |

Engine peer floors are zfb `^4.3.3`, zudo-doc `^6.1.1`, zdtp `^0.8.6`.
First-party peer floors follow the newest published release at every bump
round (ADR §13, 2026-10-13 amendment). The fixture install line uses doc
`^6.1.1` and zfb `^4.3.3`, matching the exact fixture pins.
`@zudo-sg/demo-ui` peers zfb `^4.3.3` and pins md-wasm and its zfb
devDependency to 4.3.3. Published zudo-doc 6.1.1 peers zfb `^4.3.3` and
zod `^4.3.6`; the workspace zod range `^4.6.5` already satisfies that peer. `tools/deploy` is unchanged.

`pnpm install` on pnpm **11.5.2** replaced seven lock entries and removed
seven. The lock contains no `@takazudo/zfb*@4.3.1` specifier.
`@takazudo/zfb-slugify` resolved at **4.3.3**. Root release-age exclusions
stay name-scoped except version-specific slugify `4.3.3`. Fixture native and
slugify exclusions are version-specific at `4.3.3`. The React fixture still
has no committed lock.

Installed `@takazudo/zudo-doc@6.1.1` `tsconfig.base.json` git blob is
`6c863a3ae09e10c187742b8f1461f061ce789adb`, the same blob as 6.0.0, and it
still contains `baseUrl`. Owned root, doc, and React-fixture configs were
not changed except for that reconciliation note.

`pnpm build:styleguide` was forced after install. The real Wind refresh at
zfb **4.3.3** kept **343** candidates, the candidate-set hash, and the
explanation payload. `compilerVersion` is `4.3.3`. `windConfigSha256` changed
because compiler identity is part of the provenance document. A second
refresh wrote identical bytes.

## TypeScript compiler coexistence — 2026-10-12, #990

Implementation is on `maintenance/typescript-990`, based on main
`65268a5df5b2c406c3579cde32b0b9ae71b313fc` (the #992 merge). This replaces
the plain TypeScript 7 bumps in [#982](https://github.com/Takazudo/zudo-sg/pull/982)
and [#988](https://github.com/Takazudo/zudo-sg/pull/988). Those PRs stay open
until this replacement is on main. [#963](https://github.com/Takazudo/zudo-sg/issues/963)
stays open: the migration does not change the retained-lock remedy.

### Compiler ownership

The six shared-workspace importers declare
`"typescript": "npm:@typescript/typescript6@^6.0.2"` and
`"@typescript/native": "npm:typescript@^7.0.2"`.
`fixtures/react-descriptor-host` uses the same aliases with exact versions
`6.0.2` and `7.0.2`, and still has no committed lockfile.
`fixtures/engine-host`, `fixtures/descriptor-host`, and the generated
default consumer stay on TypeScript `^5.9.0`.

Measured on Node **24.13.0** and pnpm **11.5.2**. For the repository root,
`apps/demo`, `doc`, `packages/create-zudo-sg`, `packages/demo-ui`, and
`packages/styleguide`:

- `node_modules/.bin/tsc` execs `@typescript/native/bin/tsc` from
  `typescript@7.0.2` and prints **Version 7.0.2**.
- `require("typescript")` resolves to `@typescript/typescript6@6.0.2`.
  `ts.version` is **6.0.3** because that package depends on
  `@typescript/old` (`npm:typescript@^6`), which this lock resolves as
  `typescript@6.0.3`. `createSourceFile` is a function.
- `@typescript/native/package.json` has name `typescript` and version
  **7.0.2**.

Native `tsc` is the direct alias. The 6.0.3 package is the compiler API,
not a fallback for `tsc`.

### Shared-lock delta

`pnpm install` regenerated the shared lock from the alias manifests.
`pnpm dedupe --check` then resolved **471** and passed.

Package and snapshot records: **449 → 471** (**+22**). Twenty-three
resolution keys were added and `typescript@5.9.3` was removed:

- `typescript@7.0.2`, the native compiler
- `@typescript/typescript6@6.0.2`, the `typescript` import
- `typescript@6.0.3`, the API package's `@typescript/old` dependency
- twenty optional `@typescript/typescript-<platform>@7.0.2` packages

No other package key was added or removed. Peer keys that named
`typescript@5.9.3` (Vitest, MSW, tsup, html-validate, jest-dom) now name
`@typescript/typescript6@6.0.2`.

### Audit after the shared-lock update

Fresh root `pnpm audit`: **2 low, zero moderate/high/critical**
([GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr)
esbuild, [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7)
KaTeX). Audit metadata: **139** dependencies, **298** dev dependencies,
**134** optional dependencies, **471** total. `pnpm audit --prod
--audit-level=high` passed with the one production low. `pnpm audit
--audit-level=high` passed with both lows. No override or audit ignore was
added.

| Package | Installed | Disposition |
| --- | --- | --- |
| typescript native | **7.0.2** | KEEP. Owns each importer's `node_modules/.bin/tsc`. |
| typescript API | `@typescript/typescript6` **6.0.2**, resolved API **6.0.3** | KEEP. Live `import "typescript"` / `require("typescript")` consumers. |
| esbuild | **0.27.7** retained; tsx family **0.28.2** retained | HOLD, unchanged from #991. |
| katex | **0.16.47** retained | HOLD, unchanged from #991. |
| Node types | **22.20.5** | KEEP on the Node 22 line. |
| TypeScript 5.9 consumers | `^5.9.0` in the engine-host, descriptor-host, and generated template | KEEP outside this lock. The initializer's compiler is not the compiler a generated project installs. |

### Wind provenance

`pnpm exec tsx packages/demo-ui/scripts/refresh-authored-class-coverage.ts`
ran the real `zfb wind explain` compiler at zfb **4.3.1**. The candidate
set, candidate hash, and all **343** explanations are unchanged.
`candidateSetSha256` remains
`478478942a02c3aded0a7136427019391d5362c1808c095091ccbb46f33cfd2a`.
`windConfigSha256` changed from
`f578e57532ee8ededa741cc8c3c62e57cadad9d348f7593e46874b1ac82f7feb` to
`4253392b8fe9354132d2ceee052af79f8bc7c5674a48cbf11cff12206bab70fd`
because the generator hashes the entire root lockfile. The digest was not
written by hand.

### Independent React graph

The fixture was copied outside the workspace, packed against engine
**0.5.1**, and installed with pnpm **11.5.2** on Node **24.13.0**. No
fixture lockfile is committed. The temporary consumer lock has **204**
snapshot records, versus **182** on the #991 TypeScript 5.9.3 graph. The
added records are the same coexistence closure: `typescript@7.0.2`,
`@typescript/typescript6@6.0.2`, `typescript@6.0.3`, and the twenty
optional native platform packages. Exact alias resolution is
`typescript` → `@typescript/typescript6@6.0.2` and `@typescript/native` →
`typescript@7.0.2`. `node_modules/.bin/tsc` is **7.0.2**. The API package's
`ts.version` is **6.0.3**, and `createSourceFile` is present.

That install's full audit is **one low** KaTeX finding
([GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7)).
Audit metadata: **145** dependencies, **26** dev dependencies, **53**
optional dependencies, **204** total. `pnpm audit --prod --audit-level=high`
passed. esbuild stays at the fixture's exact **0.28.2** pin, so the
workspace esbuild advisory is not in this graph. After `preview:build` and
`zudo-sg gen-token-manifest`, both `tsc --noEmit -p tsconfig.json` and
`tsc --noEmit -p preview/tsconfig.json` passed with `baseUrl` absent.

## Supported dependency consolidation — 2026-10-12, #991

Implementation is on `maintenance/supported-deps-991`, based on main
`cb10fbb0f2b041f7279e88f6e9f07e1f4af125a2`. [#981](https://github.com/Takazudo/zudo-sg/pull/981)
is merged. Source PRs [#965](https://github.com/Takazudo/zudo-sg/pull/965)–[#968](https://github.com/Takazudo/zudo-sg/pull/968)
were closed unmerged on 2026-10-12 after that integration. TypeScript 7
PRs [#982](https://github.com/Takazudo/zudo-sg/pull/982) and
[#988](https://github.com/Takazudo/zudo-sg/pull/988) stay open under
[#990](https://github.com/Takazudo/zudo-sg/issues/990).
[#963](https://github.com/Takazudo/zudo-sg/issues/963) stays open: this
batch only reruns the existing retained-lock gate.

### Baseline before the edits

Measured locally on Node **24.13.0** and pnpm **11.5.2**.
`pnpm install --frozen-lockfile` passed. Supply-chain verification and
`pnpm dedupe --check` both reported **437** resolution entries, and the
nonmutating dedupe check passed, so no compatible normalization was
pending. Root `pnpm audit`: **2 low, zero moderate/high/critical**
([GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr)
esbuild, [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7)
KaTeX). `pnpm audit --prod --audit-level=high` and
`pnpm audit --audit-level=high` passed. The production audit without that
floor exits nonzero only because of the KaTeX low.
`tools/deploy` frozen install passed with **91** supply-chain entries and
**zero** advisories on both the full and production audits.

The independent React fixture, still at exact Zod **4.3.6** and
`@types/node` **22.19.15**, installed **182** resolution entries in its
temporary consumer lock. Its full audit retained **one low** KaTeX finding
and `pnpm audit --prod --audit-level=high` passed. That install's version
assertion stopped on this Mac before the browser stages because
`os.tmpdir()` returned a `/var/folders` path whose `realpath` is
`/private/var/folders`; the audit above was taken from that retained
install. Main's merged #981 head had all 14 PR Checks green, and
Production Deploy on `cb10fbb` succeeded.

Wind provenance before the edit, from the committed fixture: zfb **4.3.1**,
**343** candidates (**310** resolved utilities, **31** ordinary classes,
**2** markers), `candidateSetSha256`
`478478942a02c3aded0a7136427019391d5362c1808c095091ccbb46f33cfd2a`,
`windConfigSha256`
`904487d61f6c65f338ca4af5e2d4be605a016393e3b8a2e10b8bcd2dc7a49a02`.

### Selected updates and decisions

| Source | Result | Ownership kept |
| --- | --- | --- |
| #983 | Zod **4.4.3 → 4.6.5** | caret ranges in root, apps/demo and doc |
| #984 | `@testing-library/jest-dom` **6.9.1 → 7.0.1** | caret in root and the engine; exact `7.0.1` in demo-ui |
| #985 | `@types/node` **22.19.21 → 22.20.5** | caret in all six shared-workspace importers |
| #986 | `@playwright/test` **1.63.0 → 1.64.0** | caret in the root manifest; lockfile `playwright` and `playwright-core` are both **1.64.0** |
| #987 | React fixture Zod **4.3.6 → 4.6.5** | exact pin; no committed fixture lockfile |
| #989 | React fixture `@types/node` **22.19.15 → 22.20.5** | exact pin; no committed fixture lockfile |

**Zero direct removals.** Zod, jest-dom, Node types and Playwright have
live consumers: the docs schema, Vitest setup in the root and the engine,
Playwright e2e and packed proofs, and TypeScript compilation. A package
was not dropped because another importer also installs it. No one-shot
unused-dependency detector was added, and no declaration was reclassified
as unused. The engine-host fixture and the generated initializer template
were left on their existing generation contract.

jest-dom **7.0.1** requires Node `>=22` and peer
`@testing-library/dom` `>=10 <11`. Its Vitest peer is optional and accepts
retained Vitest **4.1.11**. The shared lock resolves one
`@testing-library/dom@10.4.2` for the root, demo-ui and engine importers.
No direct DOM declaration was added.

### Graph delta

`pnpm install` regenerated the shared lock from the final manifests.
`pnpm dedupe --check` then exited **1**: `@types/set-cookie-parser`,
`@types/ws`, `buffer-image-size` and `happy-dom` still peered
`@types/node@22.19.21`. `pnpm dedupe` applied that compatible
normalization (`Packages: -1`). The following `pnpm dedupe --check`
passed, and `pnpm install --frozen-lockfile` was already up to date.
That dedupe is normalization of the types peer, separate from the version
upgrades.

Resolution entries: **437 → 449** (**+12**). The twelve additions are the
jest-dom 7 closure: `@testing-library/dom@10.4.2`,
`@babel/code-frame@7.29.7`, `@babel/helper-validator-identifier@7.29.7`,
`@babel/runtime@7.29.10`, `@types/aria-query@5.0.4`, `ansi-styles@5.2.0`,
`aria-query@5.3.0`, `dom-accessibility-api@0.5.16`, `js-tokens@4.0.0`,
`lz-string@1.5.0`, `pretty-format@27.5.1` and `react-is@17.0.2`.
Zod, `@types/node`, `@playwright/test`, `playwright` and `playwright-core`
replaced existing resolution entries. Workflows install Chromium with
`pnpm exec playwright install chromium --with-deps`. No Playwright Docker
image or image tag is present.

The installer reported Zod **4.6.6** as available. This lock resolves
**4.6.5**, the version selected by #983. `@types/node` **26.6.5** is a
major outside the Node 22 policy and was not installed.

### Holds and audit after the shared-lock update

Fresh root audit is unchanged: **2 low, zero moderate/high/critical**.
Deployment remains **zero**. Both high-level audit gates pass. No new
high or critical finding was introduced. No override or audit ignore was
added.

| Package | Installed | Disposition |
| --- | --- | --- |
| esbuild | **0.27.7** retained; tsx family **0.28.2** retained | HOLD. Vite **7.3.5** and tsup **8.5.1** both depend on `^0.27.0`. The advisory's patched floor is **0.28.1**, outside those ranges. Vite 8 is not a compatible substitute. |
| katex | **0.16.47** retained | HOLD. zudo-doc **6.0.0** peers `^0.16.0`. The patched floor **0.18.2** is outside that range. |
| typescript | **5.9.3** retained | HOLD for #990. The compiler-API migration is a separate batch. |
| Node types | **22.20.5** | KEEP on the Node 22 line. |

### Wind provenance

`pnpm exec tsx packages/demo-ui/scripts/refresh-authored-class-coverage.ts`
ran the real `zfb wind explain --json --stdin --project-root .` compiler
at zfb **4.3.1**. The candidate set, candidate hash and all **343**
explanations are unchanged: **310** resolved utilities, **31** ordinary
classes, **2** markers. `windConfigSha256` changed from
`904487d61f6c65f338ca4af5e2d4be605a016393e3b8a2e10b8bcd2dc7a49a02` to
`f578e57532ee8ededa741cc8c3c62e57cadad9d348f7593e46874b1ac82f7feb`
because the generator hashes the entire root lockfile together with the
unchanged engine manifest and Wind inputs. The hash inputs and the
coverage assertions were not edited, and the digest was not written by
hand.

The updated React fixture was packed and installed outside the workspace.
Exact pins resolved to Zod **4.6.5** and `@types/node` **22.20.5**, with
the retained first-party pins unchanged (zfb **4.3.1**, zudo-doc **6.0.0**,
zdtp **0.8.6**, esbuild **0.28.2**). The temporary consumer lock has **182**
resolution entries, the same count as the Zod 4.3.6 / `@types/node` 22.19.15
baseline. Its full audit remains **one low** KaTeX finding
([GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7));
the production high gate passes. The fixture still has no committed lockfile.

## Lock health follow-up — 2026-10-12, #977 / #978 / #979 / #980

Implementation: #981, based on main `b2c7cb8186d063516f4fddb68f291fb5480025b6`.
The original #963 remains open: compatible direct floors and a healthy root lock
are not a package-side guarantee for retained consumer locks.

### Consolidated updates and toolchain

Selected source changes: #965 jsdom **30.1.2** (root and demo-ui), #966
CodeMirror view **6.43.14**, #967 Lezer highlight **1.2.5**, and #968
html-validate **11.16.2** (root and doc). Source PRs #965–#968 were
closed unmerged on 2026-10-12 after #981 merged; they are not still open.
Node 22 consumer/type support, Node 24 CI, pnpm
**11.5.2**, first-party pins, Vite/Vitest, Happy DOM, Preact and esbuild/KaTeX
holds remain unchanged.

The initial install retained view 6.43.1 beside 6.43.14 and exposed incompatible
private EditorView types. Compatible pnpm dedupe normalizes the shared graph;
frozen installation and nonmutating dedupe now pass. The graph has **437
package/snapshot records** versus 438 on main; this is graph normalization and
upgraded dependency closures, not a package removal.

Registry metadata for html-validate 11.16.2 requires Node
`^22.22.0 || >=24.8.0`; its optional Vitest/@vitest/expect peers accept
`^3.2.0 || ^4.0.1 || ^5.0.0`, including retained Vitest 4.1.11.
These are development-tool requirements, not changed published consumer floors.
Local Node **24.19.0** passes root/doc types, fresh root/doc builds and both HTML
validations with their unchanged `element-permitted-content` rules.
The real zfb 4.3.1 Wind generator retains all **343 candidates** and every
explanation: **310 resolved utilities, 31 ordinary classes, two markers**.
Only generated input provenance changes. The 34 focused coverage, module identity,
highlighting and jsdom sanitizer checks pass; final integration evidence belongs
on #981 rather than substituting historical source-PR checks.

### Dependabot graph ownership and dispositions

| Graph | Before | After |
| --- | --- | --- |
| Shared root lock: root, apps/demo, doc, packages/create-zudo-sg, packages/demo-ui, packages/styleguide | `/` plus overlapping `/packages/*` and `/apps/*` | `/` owns all six importers, including doc |
| Independent deployment tools | `/tools/deploy` | `/tools/deploy` retained |
| Independent React proof | `/fixtures/react-descriptor-host` | `/fixtures/react-descriptor-host` retained |
| Workflow actions | `/` | `/` retained |
| Composite actions | `/.github/actions/*` | `/.github/actions/*` retained |

All npm directories retain `@takazudo/*` exclusions and ignore only
`@types/node` `version-update:semver-major`. Same-major Node 22 updates and
unrelated majors remain available. YAML/options validate against SchemaStore's
Dependabot v2 schema; all six actual lock importers were inspected. No hosted
updater preview is available here; schema parsing does not prove future updater
execution. #969's complete workspace proposal is the existing ownership evidence.

State refreshed before implementation: #969/#970/#971/#972/#973/#975 are closed
unmerged under Node 22 policy; #971 was green and was not closed for CI failure.
#974 is closed unmerged as the exact duplicate of #965. No duplicate closure
comments were posted. #965–#968 were closed unmerged on 2026-10-12 after
#981 merged into `cb10fbb`.

### Packed retained-lock browser evidence

`pnpm verify:retained-lezer-lock --keep` passes all seven stages with the real
packed engine **0.5.1**, outside the workspace, on Node **24.19.0**, pnpm
**11.5.2** and system Chromium **154.0.8037.57**. A separate clean-install
control precedes the intentionally valid retained lock; diagnostic assets are
created in temporary storage and never copied into the initializer template.
`--keep` retains stage reports, command logs, actual resolution graphs,
before/after locks and browser evidence; CI runs the same command without it.

Frozen and ordinary installations preserve the seeded lock byte-for-byte:
highlight resolves common **1.5.2** while language/parser paths resolve
**1.5.3**. Fresh Node processes inspect real package paths at every stage to
avoid cached resolutions across reinstalls. Both TSX source and editable CSS
lose syntax spans and emit two CodeMirror highlighter plugin errors. The packed
minifier renames `tags` to `s`, yielding `TypeError: s is not iterable` with
`HighlightStyle.style`, `highlightTags`, `HighlightBuilder.highlightRange`,
`highlightTree` and `TreeHighlighter.buildDeco` in the captured stack. The
negative assertion requires that specific failure path and rejects other errors.

| Browser stage | TSX spans | Edited CSS spans | Errors | Live CSS apply / clear | Host isolation |
| --- | --- | --- | --- | --- | --- |
| Clean packed control | 5 | 8 | 0 | pass / pass | pass |
| Retained split diagnostic | 0 | 0 | 2 expected highlighter failures | pass / pass | pass |
| After consumer dedupe | 5 | 8 | 0 | pass / pass | pass |

Every stage has zero failed asset requests. `pnpm dedupe --check` exits **1**
and names the common 1.5.2 → 1.5.3 repair without mutating the split lock.
`pnpm dedupe --ignore-scripts` recovers one real common identity; another frozen
install and nonmutating dedupe check pass. Removing generated `dist` and
`.zfb-build` before rebuilding prevents stale bundles from substituting for
recovery. The same browser assertions then verify actual syntax, CSS and errors.

Final local integration also passes 1,572 root unit tests, 740 engine tests,
82 existing browser cases, root/doc types, all three builds/link checks,
root/doc HTML validation, template checks, descriptor/React/initializer packed
proofs and actual Node **22.23.3** packed imports/types/build. Root audit retains
only the two low holds; deployment remains zero and React retains one low KaTeX
finding. Required final-head CI and independent review are recorded on #981.

Local pinned Playwright installation is blocked by destination policy; local
browser evidence uses the available system Chromium. The existing packed
styleguide proof passes static stages but its direct dev Counter probe logs an
implicit `/favicon.ico` 404 under that browser (CDP confirmed the URL while
Counter updates 3 → 4). Its assertions are unchanged; this local command is
reported as failed, not passed. CI's pinned-browser styleguide check passed on
the first implementation head, and the final combined head requires its own
complete gate. No local error was filtered out or starter template changed.

### Retained-lock remedy assessment

Current primary upstream guidance was inspected on 2026-10-12. CodeMirror author
Marijn Haverbeke recommends inspecting installed dependencies and avoiding
separate CodeMirror/Lezer copies, including private dependencies behind symlinks:
[upstream discussion](https://discuss.codemirror.net/t/help-resolving-dependency-conflicts-between-lezer-and-codemirror/9315).
[pnpm dedupe documentation](https://pnpm.io/cli/dedupe) describes compatible
lock normalization and the nonmutating, nonzero diagnostic `--check` result.
The documented recovery is verified specifically with pnpm 11.5.2; current
online documentation also describes later pnpm behavior, which is not claimed
as tested here.

Fresh primary npm metadata still permits common 1.5.2: highlight **1.2.5** uses
`^1.3.0`, lr **1.4.11** uses `^1.0.0`, language **6.13.1** uses `^1.5.0`,
CSS **1.3.9** and JavaScript **1.5.6** use `^1.2.0`; latest common is **1.5.3**.
The common 1.5.2 published source allocates NodeProp IDs within its own module,
so two compatible copies can interpret property IDs differently.
No supported compatible package-side remedy was established by the bounded
metadata/source/guidance investigation. No speculative pins, overrides,
editor replacement or release was added. #963 retains its original delivery
requirement; consumer deduplication and the bounded diagnostic child do not
redefine it as documentation-only.

## Current audit — 2026-10-11, sweep #950 / maintenance #951 / React proof #952

This section supersedes the historical decisions below. The zfb migration is
already shipped by #949/#924; this sweep completes #921's remaining dependency
register obligation. Starting main: `429ac055b98c44c68ab6c0722c0b567a6024e5c8`.
Use Node 24 for CI and pnpm **11.5.2**; retain the Node 22 consumer floor,
zfb **4.3.1**, zudo-doc **6.0.0**, zdtp **0.8.6**, Vite **7.3.5** and Vitest **4.1.11**.

### Scope, ownership, and decisions

All ten original manifests were inspected: root, doc, apps/demo, demo-ui, engine,
initializer, its unit fixture, both foreign-install hosts, and the generated
initializer template. Scripts, hooks, workflows, CSS, peers, package exports and
foreign installs supplement import scanning. The new deployment-tool workspace
is an eleventh manifest with its own lock and audit. The React proof fixture
introduced by #960 is a twelfth manifest and has a separately installed and
audited graph; neither the root nor deployment audit covers it.

**Zero npm dependency removals or replacements.** Deliberate KEEP: engine Preact
for the opaque zdtp adapter; CodeMirror and Lezer for real editors; PostCSS for
CSS parsing and authored-class coverage; DOMPurify and jsdom for real sanitizer
behavior; Happy DOM for island tests; Culori and its types for independent color
checks; tsx for contrast and provenance scripts; formatters, native build tools,
MSW's browser worker, history-server and required/optional framework peers.
`docHistory: true` and `bundleZdtp: true` still have consumers even where their UI
switches are disabled. No replacement code or abandon-rule exception was needed.

Demo-ui now directly declares development PostCSS `^8.5.28`, resolving to 8.5.29.
The three workspace Happy DOM declarations pin 20.14.6, matching the verified
engine-host/template family. No unsafe evaluation defaults were enabled; the
jsdom sanitizer tests and runtime sanitizer probe remain intact.

Configuration hygiene removed only the five exact formatter `1.3.0-next.5`
release-age exceptions and apps/demo's ignored `pnpm.onlyBuiltDependencies` block.
These remove **zero packages**. Root `allowBuilds` still permits esbuild, Lefthook
and MSW. The independent deployment workspace has its own explicit native policy.

### Application audit dispositions

Fresh baseline audit: **34 advisory records: 1 critical, 15 high, 13 moderate,
5 low**. The maintained lock has **2 low, zero moderate/high/critical** records.
`pnpm audit --prod --audit-level=high` passes. These counts describe dependency
findings, not demonstrated browser exploits. Compatible transitive updates use
published parent ranges; no cross-range overrides or audit ignores were added.

| Package | Installed change | Disposition | Exact baseline advisory records |
| --- | --- | --- | --- |
| `brace-expansion` | 5.0.6 → 5.0.12 | RESOLVED | [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) (high), [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg) (high), [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895) (high), [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) (moderate), [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) (high), [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) (high) |
| `dompurify` | 3.4.15 → 3.4.16 | RESOLVED | [GHSA-p98j-92pf-mc4p](https://github.com/advisories/GHSA-p98j-92pf-mc4p) (low), [GHSA-6688-9rhm-gjv2](https://github.com/advisories/GHSA-6688-9rhm-gjv2) (low) |
| `esbuild` | 0.27.7 retained; separate 0.28.1 → 0.28.2 | HOLD — compatible upstream update required | [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) (low) |
| `fast-uri` | 3.1.2 → 3.1.8 | RESOLVED | [GHSA-v2hh-gcrm-f6hx](https://github.com/advisories/GHSA-v2hh-gcrm-f6hx) (high), [GHSA-7p8r-x3mc-p8w7](https://github.com/advisories/GHSA-7p8r-x3mc-p8w7) (high), [GHSA-f65p-4m7j-42xc](https://github.com/advisories/GHSA-f65p-4m7j-42xc) (high), [GHSA-fph4-wmhf-6fwf](https://github.com/advisories/GHSA-fph4-wmhf-6fwf) (high), [GHSA-jqff-g426-hqxp](https://github.com/advisories/GHSA-jqff-g426-hqxp) (high), [GHSA-4c8g-83qw-93j6](https://github.com/advisories/GHSA-4c8g-83qw-93j6) (high), [GHSA-qw65-cvwx-89v3](https://github.com/advisories/GHSA-qw65-cvwx-89v3) (high), [GHSA-hrr3-gc8f-f4qj](https://github.com/advisories/GHSA-hrr3-gc8f-f4qj) (moderate) |
| `happy-dom` | 16.8.1 → 20.14.6 | RESOLVED | [GHSA-37j7-fg3j-429f](https://github.com/advisories/GHSA-37j7-fg3j-429f) (critical), [GHSA-w4gp-fjgq-3q4g](https://github.com/advisories/GHSA-w4gp-fjgq-3q4g) (high), [GHSA-6q6h-j7hj-3r64](https://github.com/advisories/GHSA-6q6h-j7hj-3r64) (high) |
| `hono` | 4.12.26 → 4.13.13 | RESOLVED | [GHSA-xgm2-5f3f-mvvc](https://github.com/advisories/GHSA-xgm2-5f3f-mvvc) (moderate), [GHSA-hvrm-45r6-mjfj](https://github.com/advisories/GHSA-hvrm-45r6-mjfj) (moderate), [GHSA-w62v-xxxg-mg59](https://github.com/advisories/GHSA-w62v-xxxg-mg59) (moderate), [GHSA-8j4g-w8fx-2239](https://github.com/advisories/GHSA-8j4g-w8fx-2239) (moderate), [GHSA-f23p-vx2j-j53r](https://github.com/advisories/GHSA-f23p-vx2j-j53r) (moderate), [GHSA-79qm-7rj5-m7r9](https://github.com/advisories/GHSA-79qm-7rj5-m7r9) (low), [GHSA-54fx-42gc-7vw4](https://github.com/advisories/GHSA-54fx-42gc-7vw4) (moderate), [GHSA-gqvv-2mrq-wpjv](https://github.com/advisories/GHSA-gqvv-2mrq-wpjv) (moderate), [GHSA-g6gw-c38x-mqfc](https://github.com/advisories/GHSA-g6gw-c38x-mqfc) (moderate), [GHSA-crvj-82cr-hjcx](https://github.com/advisories/GHSA-crvj-82cr-hjcx) (moderate), [GHSA-hxh3-vqpv-xpqv](https://github.com/advisories/GHSA-hxh3-vqpv-xpqv) (moderate) |
| `katex` | 0.16.47 retained | HOLD — compatible upstream update required | [GHSA-238p-pmpm-9mq7](https://github.com/advisories/GHSA-238p-pmpm-9mq7) (low) |
| `smol-toml` | 1.8.0 → 1.9.1 | RESOLVED | [GHSA-r4xh-jqrq-34v2](https://github.com/advisories/GHSA-r4xh-jqrq-34v2) (moderate) |
| `source-map-js` | 1.2.1 → 1.2.2 | RESOLVED | [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) (high) |

The esbuild hold is the 0.27.7 family required by Vite 7.3.5 and tsup 8.5.1
(`^0.27.0`); the patched floor is 0.28.1. The separate tsx family is patched.
Wait for a compatible Vite 7/tsup update or upstream backport, then rerun the
zudo-react transform and packed-host checks. Vite 8 is not a compatible substitute.
KaTeX's patched floor 0.18.2 falls outside zudo-doc 6.0.0's `^0.16.0` peer;
request a supported upstream peer update and verify math output before adopting it.
Both are explicit low-severity holds, not a zero-audit claim. smol-toml 1.8.1 is
not published; 1.9.1 is available, patched and inside zudo-doc's `^1.8.0` range.

### Source PR reconciliation and CodeMirror regression

#915/#918/#919 are implemented as a compatible tuple: language 6.13.1,
commands 6.11.1, state 6.7.6, view 6.43.1, highlight 1.2.3, lr 1.4.11 and one
common 1.5.3 identity. Commands requires state `^6.7.0`. At #915's exact head
`44d1215d45c349840ad8d303043405cbfff07f7e`, common 1.5.2/1.5.3 split NodeProp
identities: both allocate property 8, letting highlighting read language data as
a highlighting rule. Independent reproduction captured `tags is not iterable`
and absent TSX/CSS highlighting while the six old editor tests still passed.
Two new regression tests fail there and pass on this tuple. A real browser test
also edits and clears Live CSS, checks iframe computed styles and host isolation,
and retains console/page error assertions. No production editor workaround was added.
`module-identity.test.ts` additionally pins this repository's graph to one
resolved instance each of `@lezer/common`, `@lezer/highlight`,
`@codemirror/language` and `@codemirror/state` across their consumers.

#916 updates retained tsx 4.23.13 → 4.23.15, replacing its esbuild 0.28.1/platform
family with 0.28.2. It does not introduce a third family. #917 updates DOMPurify
3.4.15 → 3.4.16. #920 remains the already-closed duplicate. #922's setup-node
7.1.0 pin now covers the shared action and both publish workflows, plus the new
deployment setup action; Dependabot's github-actions entry scans
`.github/actions/*` as well as the workflows, so composite-action pins are not
missed again. #923's download-artifact 8.0.2 pin covers all six sites;
artifact names, tar extraction, destinations and authorization conditions remain.
Source PRs stay open until their verified replacement reaches main. This register
does not itself authorize closing #908 or any incomplete parent.

#### Consumer lock compatibility follow-up: #963 remains open

The tuple above proves this repository's graph and the freshly installed packed
consumers; it does not guarantee a single Lezer identity in an existing consumer
lock. A separate foreign probe used the exact compiled editor modules with all
seven direct dependencies already at the tested versions: commands 6.11.1,
lang-css 6.3.1, lang-javascript 6.2.5, language 6.13.1, state 6.7.6,
view 6.43.1 and highlight 1.2.3. Its deliberately seeded, valid lock retained
highlight → common 1.5.2 while the other parser paths used common 1.5.3,
matching the historical split in #915. Frozen and normal pnpm 11.5.2 installs
preserved it. All four TSX/CSS editable/read-only probes logged
`tags is not iterable` and lost highlighting, even though construction and edits
did not throw. This is an isolated compiled-editor probe with Happy DOM, not a
complete packed-host browser proof.

In that consumer, `pnpm dedupe --check` detected the split;
`pnpm dedupe --ignore-scripts`
unified common at 1.5.3, after which the same four probes highlighted correctly
without plugin errors. Baseline `429ac055` already allowed every direct version
in this graph and has the same editor implementation. This is a pre-existing
consumer-lock constraint, not a newly introduced React-preview regression.

Raising the remaining direct floors, adding a direct common dependency, or
checking only the root lock does not establish a universal fix. Inspected
published metadata still permits common 1.5.2: highlight 1.2.5 uses `^1.3.0`,
lr 1.4.11 uses `^1.0.0`, language 6.13.1 uses `^1.5.0`, and the latest inspected
CSS/JavaScript parsers 1.3.9/1.5.6 use `^1.2.0`. No speculative pin, override,
or editor replacement was added. Affected consumers should deduplicate their
own graph and verify actual source highlighting and Live CSS editing. Keep
#963 open for retained-lock packed-host coverage and upstream shared-identity
guidance; fresh-install success alone does not close it.

### Counts separated by cause

| Phase | Packages / snapshots | Meaning |
| --- | --- | --- |
| Refreshed baseline | 433 / 433, six importers | Frozen install and nonmutating dedupe check pass; no baseline dedupe saving established |
| Security/ownership commit `613ce8f` | 439 / 439 | Net +4 Happy DOM support records; +2 temporary PostCSS/nanoid duplicates after the ownership declaration |
| npm reconciliation `68dc86b` | 438 / 438 | +1 CodeMirror streamparser; dedupe removes the two superseded PostCSS/nanoid records; version-family replacements otherwise net zero |
| Package removals | 0 | No runtime dependency deleted or rewritten |
| Deployment tooling, separate lock | 91 / 91, one importer | New dev/operations cost, not application reduction |
| React consumer proof, separate installed lock | 182 / 182, one importer | New private fixture cost; no React dependency added to the engine, root workspace or default initializer |

The maintained application graph is five records larger than baseline. At
maintenance integration, root/demo builds emit 89/74 pages; the root HTML
inventory is exactly the same 88 routes. Root emitted files remain 378 and
standalone preview CSS is byte-identical in that scoped maintenance comparison.
HTML asset references change with the upgraded bundles;
no claim of byte-identical application output is made for dependency upgrades.
The real authored-class generator still reports zfb 4.3.1, 343 candidates:
310 resolved utilities, 31 ordinary classes and two markers. Only its declared
input provenance changes; its expected hash was never manually repaired.

### Independent deployment graph

`tools/deploy` starts from the requested Wrangler 4.85.0 proposal, whose isolated
audit found **10 high, 11 moderate, 6 low** findings across 89 records. It is
therefore replaced with tested same-major **4.149.0**, pinned with a committed
lock. Both full and production audits now find **zero** advisories across 91
records (31 dependencies and 60 optional platform entries). Frozen install and
version checks pass. Native approvals cover esbuild, workerd and Sharp; fsevents
is explicitly denied. Initial 4.85.0 installation also exposed Sharp's required
build-policy classification; the final strict install succeeds.

| Package in rejected 4.85.0 graph | Final disposition | Status | Exact initial advisory records |
| --- | --- | --- | --- |
| `esbuild` | Resolved in the locked Wrangler 4.149.0 graph | RESOLVED | [GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr) (low) |
| `sharp` | Resolved in the locked Wrangler 4.149.0 graph | RESOLVED | [GHSA-f88m-g3jw-g9cj](https://github.com/advisories/GHSA-f88m-g3jw-g9cj) (high), [GHSA-rgj7-g3m4-5g8c](https://github.com/advisories/GHSA-rgj7-g3m4-5g8c) (high), [GHSA-wq5f-xc86-pv6w](https://github.com/advisories/GHSA-wq5f-xc86-pv6w) (high) |
| `undici` | Resolved in the locked Wrangler 4.149.0 graph | RESOLVED | [GHSA-vmh5-mc38-953g](https://github.com/advisories/GHSA-vmh5-mc38-953g) (high), [GHSA-p88m-4jfj-68fv](https://github.com/advisories/GHSA-p88m-4jfj-68fv) (moderate), [GHSA-vxpw-j846-p89q](https://github.com/advisories/GHSA-vxpw-j846-p89q) (high), [GHSA-hm92-r4w5-c3mj](https://github.com/advisories/GHSA-hm92-r4w5-c3mj) (high), [GHSA-g8m3-5g58-fq7m](https://github.com/advisories/GHSA-g8m3-5g58-fq7m) (low), [GHSA-pr7r-676h-xcf6](https://github.com/advisories/GHSA-pr7r-676h-xcf6) (moderate), [GHSA-8xcm-r25x-g524](https://github.com/advisories/GHSA-8xcm-r25x-g524) (moderate), [GHSA-4cwx-7wf7-3272](https://github.com/advisories/GHSA-4cwx-7wf7-3272) (high), [GHSA-m8rv-5g2x-5cg5](https://github.com/advisories/GHSA-m8rv-5g2x-5cg5) (moderate), [GHSA-jr45-8vmc-qm54](https://github.com/advisories/GHSA-jr45-8vmc-qm54) (moderate), [GHSA-v3r7-h72x-cjcm](https://github.com/advisories/GHSA-v3r7-h72x-cjcm) (moderate), [GHSA-35p6-xmwp-9g52](https://github.com/advisories/GHSA-35p6-xmwp-9g52) (low), [GHSA-pmjh-fq2x-6v4x](https://github.com/advisories/GHSA-pmjh-fq2x-6v4x) (moderate), [GHSA-r53p-7pc4-xj5r](https://github.com/advisories/GHSA-r53p-7pc4-xj5r) (low), [GHSA-rfgv-xxqx-mfg5](https://github.com/advisories/GHSA-rfgv-xxqx-mfg5) (high), [GHSA-3xpg-4rpp-hhhm](https://github.com/advisories/GHSA-3xpg-4rpp-hhhm) (moderate), [GHSA-2jfj-6hjv-fm6j](https://github.com/advisories/GHSA-2jfj-6hjv-fm6j) (moderate), [GHSA-2gqq-gqf2-x968](https://github.com/advisories/GHSA-2gqq-gqf2-x968) (low), [GHSA-w293-vg96-wgc3](https://github.com/advisories/GHSA-w293-vg96-wgc3) (high), [GHSA-8436-99hf-9mmv](https://github.com/advisories/GHSA-8436-99hf-9mmv) (low), [GHSA-rx4f-c7p8-82vq](https://github.com/advisories/GHSA-rx4f-c7p8-82vq) (moderate) |
| `ws` | Resolved in the locked Wrangler 4.149.0 graph | RESOLVED | [GHSA-58qx-3vcg-4xpx](https://github.com/advisories/GHSA-58qx-3vcg-4xpx) (moderate), [GHSA-96hv-2xvq-fx4p](https://github.com/advisories/GHSA-96hv-2xvq-fx4p) (high) |

The local-binary wrapper resolves from this isolated install and fixes its cwd
to the repository root. Root/demo dry runs, invocation from another cwd, and a
missing-install failure check pass. No fallback package download, publication or
real deployment was used for validation. See DEPLOY.md for all three site dry
runs. Dependabot covers `/tools/deploy`; `doc/` belongs to the root shared lock,
so no overlapping independent update entry is added. Standalone consumer hosts
are maintained by their packed verifiers; generated templates are synchronized
from engine-host, not independently updated by Dependabot.

### Independent React consumer graph

`fixtures/react-descriptor-host` pins React and ReactDOM **19.3.0**, matching
React types **19.3.0**, Monaco **0.57.0**, DOMPurify **3.4.16**, esbuild **0.28.2**
and TypeScript **5.9.3**. Its zfb 4.3.1, zudo-doc 6.0.0 and zdtp 0.8.6 contracts
match the application. React belongs only to the host-owned external preview;
the catalog and engine remain on zudo-react.

The actual foreign install has **182 package/snapshot records**, one importer,
and **one low** advisory, KaTeX 0.16.47 / GHSA-238p-pmpm-9mq7, under the same
zudo-doc peer constraint described above. There are **zero moderate, high or
critical** findings; its separate production high-severity audit passes. The
audit metadata divides the graph into 145 dependencies, four development
dependencies and 33 optional platform entries. These records are a separate
proof cost, not application dependency removals or additions.

Monaco includes both a package dependency and a vendored DOMPurify 3.4.15 ESM
copy. The fixture's scoped `monaco-editor>dompurify: 3.4.16` override handles the
installed package, while its exact esbuild resolver substitutes the patched
3.4.16 ESM module for Monaco's vendored import. The emitted preview metafile
must contain the patched module and exclude the vendored file; an audit of
package metadata alone cannot prove that browser fix. This disposition addresses
GHSA-p98j-92pf-mc4p and GHSA-6688-9rhm-gjv2 without changing engine dependencies.

The documented `pnpm verify:react-descriptor-host-install` command ensures the
engine build is current before packing. The verifier installs that artifact
outside the workspace, records installed versions and audits that actual graph. As with the
existing packed hosts, it generates a fresh foreign lock instead of committing
a lock tied to a changing local tarball integrity. Direct fixture versions are
pinned; transitive resolutions are audited on each verification run. `--keep`
retains the installed lock and audit evidence for diagnosis. This policy differs
from `tools/deploy`, whose committed lock is always installed frozen. Dependabot
covers the React fixture manifest; its build outputs and captures stay local.

### Verification evidence and integration gate

Newly executed baseline at `429ac055`: frozen install, `pnpm dedupe --check`,
root/demo builds, and 168 unit files / 1,448 tests pass. Knip 6.41.0 initially
could not load Playwright until both baseline builds existed; after both builds
it reports only the live token-lint declaration and the system `realpath` binary.
Those detector warnings are KEEP, not removal instructions.

Happy DOM 20.14.6 passes all 1,448 tests. M1's final generated graph passes 79
focused tests and frozen install. M2 passes 62 dependency/editor/sanitizer tests,
the remaining editor contract tests, all 13 preview-token-panel browser cases,
and the additional real Live CSS browser test. Scoped root/demo builds pass.
Independent review approved M1/M2, with its requested browser gap addressed in
`50e6fd1`. Final maintenance-head integration commands, packed consumer results,
doc dry run and current-head CI/review evidence are recorded on the implementation
PR before any merge. Historical migration evidence below is not relabeled as a
new test run. #921 closes only after the completed register reaches main.

## Historical audits

The following dated records describe their original revisions, including obsolete
Tailwind and Preact-host decisions. They are retained as history, not current guidance.

## Removed on 2026-09-20: three obsolete root declarations and 117 packages

The root declarations for `mermaid`, `minisearch`, and
`remark-cjk-friendly` were removed after the integration checks deferred by
the 2026-09-15 audit. All three were scaffold-era declarations with no current
package import, peer contract, config-string resolution, script/CI use, or
consumer on cached remote branches.

| Removed declaration | Evidence and effect |
| --- | --- |
| `mermaid` | zudo-doc 5.25.0 renders diagrams through its own pinned `https://esm.sh/mermaid@11.15.0` dynamic import and explicitly has no package dependency. The unused local Mermaid 12 declaration removed 109 lockfile package records; it did not change the browser renderer or remove that separate CDN supply-chain surface. |
| `minisearch` | The current search widget explicitly uses its built-in fetch, substring matching, weighting, and ranking code. Neither first-party code nor zudo-doc imports MiniSearch. Removing the leaf declaration removed one package record. |
| `remark-cjk-friendly` | zudo-doc forwards `cjkFriendly` to zfb 2.20.0, whose native Markdown pipeline owns the CJK emphasis and autolink-boundary plugins. No JavaScript remark plugin is loaded. Removing the obsolete declaration removed seven package records while preserving `cjkFriendly: true`. |

Three independent adversarial checks covered hidden consumption, behavioral
fidelity, and value versus churn. All upheld every removal. No replacement
code was added.

Before the removals, `pnpm dedupe` also collapsed five stale compatible
resolutions. That normalization moved `dompurify` 3.4.11 to 3.4.15 and unified
older `tsx`, `postcss`, and `tinyexec` resolutions already permitted by their
manifest ranges. It reduced the lockfile package section from 683 to 678
entries. The three declaration removals then reduced it from 678 to 554: 117
records are attributable to their dependency closures, while the remaining
seven-record net reduction comes from lockfile normalization and shared graph
changes. The full change is 129 fewer package records than the untouched base.

Verification passed with a frozen install, the full workspace check, root,
doc, and demo production builds, the 135-file / 1,152-test root unit suite, and
the packed foreign-host installation proof. Emitted root HTML still contains
the generated search client and the pinned Mermaid runtime import; root builds
still emit 89 pages.

## Audited on 2026-09-15: two packages removed, runtime contracts preserved

Audited on 2026-09-15 for [#700](https://github.com/Takazudo/zudo-sg/issues/700),
against post-#696 commit `ca7ea11da65b83281f212d2d22e45f4ec4f4dca2`.
The scope was the root, `doc`, `apps/demo`, `packages/demo-ui`, and
`packages/styleguide` manifests. `fixtures/engine-host` was excluded.

The decision rule is used versus unused. A direct import needs a direct
declaration even when another package already installs it. Uncertain removals
stay KEEP. Knip 6.35.1 supplied candidates; source, config, scripts, installed
framework output, and cached remote branches supplied the verdicts.

## Removed: one declaration and five obsolete files

| Removed item | Evidence and effect |
| --- | --- |
| Root `remark-directive` | No source, config, script, MDX, installed zudo-doc runtime, or zfb native-binary reference. `zfb.config.ts` supplies a directive vocabulary to zudo-doc's preset, which passes it to zfb's native Markdown features. No JavaScript remark plugin is configured. |
| `src/utils/content-files.ts` | None of its file-path or exported-symbol references has a current consumer. The current collection/navigation flow uses `zfb/content` and package route context. |
| `src/utils/smart-break.tsx` | No current consumer of its path or exports. Installed zudo-doc chrome and content components import the package's own `smart-break/index.js`. |
| `src/components/preset-generator.tsx` | An unreferenced component returning `null`; its former `pages/lib/_preset-generator` import chain is absent. |
| `src/config/frontmatter-preview-defaults.ts` | No consumer of the file or `DEFAULT_FRONTMATTER_IGNORE_KEYS`; root frontmatter preview is disabled. |
| `scripts/migrate-hex-to-oklch.mjs` | Completed one-time palette migration, with no script, hook, workflow, documentation, or source caller. The live contrast tools still use Culori. |

The lockfile was regenerated once from the final manifests. Its `packages`
section changed from **673 to 671** entries: `remark-directive@3.0.1` and
`micromark-extension-directive@3.0.2` disappeared. No retained package version
changed. `mdast-util-directive` stays because `@takazudo/zfb-md-wasm` uses it.
The source deletions do not remove any additional packages.

Each removal was challenged for hidden consumers, behavioral changes, and
value versus maintenance cost. These are deletions, with no replacement parser,
color conversion, or rendering implementation. Searches covered aliases,
exported symbols, dynamic imports, script commands, package-generated imports,
and cached origin branches. An old Dependabot actions/cache branch still has a
pre-migration sidebar importing `smart-break`; its branch delta changes only
the workflow, with no change to that caller or utility since its merge base.
It introduces no incoming source consumer.

## Added: dependencies now belong to their consumers

| Declaration | Evidence |
| --- | --- |
| `apps/demo` dev dependency `vitest` | Seven demo test files import it; the demo typecheck includes those tests. Root Vitest remains the test runner. |
| `apps/demo` dev dependency `@testing-library/preact` | `pages/__tests__/_mdx-image.test.tsx` imports `render` and `screen`. |
| `packages/styleguide` dev dependency `@types/culori` | The strict TypeScript token-manifest test imports Culori, which ships no types. The root declaration previously supplied those types through ancestor resolution. |

All three additions reuse existing locked versions and add **zero packages**.
The reverse import audit found no missing npm runtime dependency in
`packages/styleguide/src`: its CodeMirror modules, renderer, PostCSS, Tailwind
compiler/scanner, Preact, zfb, zudo-doc, and zdtp are declared dependencies or
required peers. `virtual:*` modules come from the configured plugins;
`zfb/content` and `zfb/config` are framework modules, not an undeclared npm
package named `zfb`. CSS imports were checked too: doc's Tailwind imports are
handled by zfb 2.17's embedded Tailwind stylesheet resolver.

## Considered and kept: detector warnings are not removal instructions

| Dependency or group | Verdict and evidence |
| --- | --- |
| `preact-render-to-string` in root and `doc` | KEEP conservatively. The native zfb executable contains its Preact adapter and renderer, so an import scan cannot establish the host resolution contract. The adoption instructions still list the host declaration. Removing it has no package-count payoff while demo tests and the engine import it directly; host build verification is required before revisiting it. |
| `preact-render-to-string` in `apps/demo`, `packages/demo-ui`, and `packages/styleguide` | KEEP: direct imports in demo layout tests, story source-drift tests, and engine `catalog/component-thumb.tsx`, respectively. The engine's declaration remains a runtime dependency. |
| `mermaid` | KEEP under #700's protected scope. The old undeclared-peer rationale no longer describes the inspected zudo-doc 5.24 output: `dist/code-syntax/mermaid-init-script.js` loads pinned `https://esm.sh/mermaid@11.15.0`. Local necessity is unproven; revisit with explicit feature/build validation. |
| `minisearch` | KEEP under #700's protected scope. There is no current bare import in first-party or installed zudo-doc runtime code, and `_search-widget-script.ts` explicitly describes its built-in search. The historical undeclared-peer verdict is not fresh proof of usage. Search behavior verification is needed before a later removal. |
| `remark-cjk-friendly` | KEEP under #700's protected scope. Root `cjkFriendly` remains enabled; zudo-doc passes it to zfb's Markdown settings, and the inspected package output has no bare import. Preserve it until a later audit verifies the CJK rendering contract without it. |
| `diff`, `katex`, `zod` | KEEP in root and doc. zudo-doc's installed manifest declares these peers; its runtime imports `diff` from `dist/doc-history/index.js`, `katex` from `dist/math-block/index.js`, and `zod` from `dist/preset.js` and schema modules. Optional feature peers can still be reached by static package routes. Root/demo schema code also imports Zod directly. |
| `@tailwindcss/vite`, `tailwindcss` | KEEP existing host declarations: root and demo enable Tailwind in config and directly import its CSS. Demo-ui exposes Tailwind tokens and declares a Tailwind peer plus a matching development copy. Config/framework integration and CSS are outside a plain JavaScript import detector's view. |
| `msw` | KEEP: the contact-form demo dynamically imports `msw` and `msw/browser`. `msw.workerDirectory`, the allowed postinstall, and the documented `bundle.mainFields` setting preserve the worker and resolver contract. |
| `@takazudo/mdx-formatter` | KEEP: Lefthook and `scripts/run-b4push.sh` invoke its `mdx-formatter` binary through `pnpm exec`. |
| `@takazudo/zudo-design-token-lint` | KEEP: root `lint:tokens` resolves and runs its installed `dist/cli.js`. Knip's separate `realpath` warning is the system utility used by that script. |
| `vite-plus` | Development only. `vp pack` runs tsdown in unbundle mode and copies routes and types after compilation. |
| `culori`, `@types/culori` | KEEP: root contrast utilities and `scripts/ui-contrast-pairs.ts` use its color conversions; the engine token-manifest tests use it as an independent color oracle. Deleting the migration script does not retire these consumers. |
| `happy-dom`, `jsdom` | KEEP: root/demo-ui Vitest config and engine test annotations select happy-dom. The root suite also runs demo-ui's explicit jsdom sanitizer tests; those tests document that happy-dom 16 does not exercise DOMPurify faithfully. These are deliberately different test environments. |
| `@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` | KEEP the aligned 2.21.1 host pins. They provide the CLI, collection/config modules, router, and Markdown runtime. Demo-ui dynamically imports the WASM renderer. Required zudo-doc peers also explain declarations with no local imports. |
| `@takazudo/zudo-doc`, `@takazudo/zudo-doc-history-server`, `@takazudo/zdtp` | KEEP: preset/routes/chrome use zudo-doc; enabled root history consumes its history-server peer; the engine runtime and the host's preview token panel use zdtp, and the injected `/tokens` route needs it at build time. The engine's zfb/zudo-doc/zdtp/Preact peers remain required after #696. |
| Workspace packages, `dompurify`, CodeMirror packages, `postcss`, `@tailwindcss/node`, `@tailwindcss/oxide` | KEEP: component/story imports, the live Markdown sanitizer, code-panel editor setup, CSS parsers, and preview stylesheet compilation all have direct consumers. Publishable-package runtime dependencies were not modified. |
| Preact, TypeScript, Node types, Testing Library, Vitest, Playwright, `html-validate`, `lefthook`, `tsx` | KEEP: JSX/runtime imports, compiler configuration, test imports and setup, existing check/test commands, git hooks, and `contrast:audit` own these declarations. Each workspace retains the declarations needed by its own sources and scripts. |

The 2026-09-24 Dependabot proposals to raise `@types/node` from 22 to 26
were declined. The published packages declare Node 22 as their minimum runtime,
and the Node 22 type range keeps that compatibility visible to TypeScript. The
CI build uses Node 24; that alone does not raise the consumer runtime floor.

## Kept: remaining file warnings have explicit scope or consumers

The audit-only Knip config supplies zfb pages, stories, CSS, and package build
scripts as entrypoints. Its Playwright plugin is disabled because evaluating
`playwright.config.ts` requires production `dist`; the config and e2e files
remain real test entrypoints. The unconfigured scan's route/island warnings
were therefore not treated as dead files.

`src/config/z-index-tokens.ts` is read as text by `scripts/gen-z-index.mjs`.
The additional candidates `src/types/heading.ts`,
`src/config/frontmatter-preview-renderers.tsx`, and the three files under
`src/components/content/` were inspected but retained: they are outside the
five-file deletion scope, contain types or former customization adapters, and
produce no additional dependency removal. They are not claimed to have a
current reachable route consumer.

## Kept: duplicate versions and repeated workspace declarations are deliberate

`pnpm dedupe --check` passed on the untouched post-#696 base. The remaining
version families include esbuild 0.27.7/0.28.1 (tsup versus zudo-doc/tsx),
`@types/unist` 2/3 (different Markdown dependencies), and
`dom-accessibility-api` 0.5/0.6 (Testing Library DOM versus jest-dom).
Other retained families include Commander, Chalk, d3/layout internals,
happy-dom/jsdom support libraries, and platform-specific tool binaries.
This audit does not force incompatible upstream ranges to one version.

The same Preact, framework, test-tool, and Tailwind declarations occur in
multiple workspaces because each consumer owns its dependency contract.
The engine pairs required peer ranges with development pins so it can build
and test locally without treating the root host as its installation contract.

## Explicit non-goals: preserve behavior and use integration checks for full builds

- No dependency replacement was written. The 40-line/one-correction abandon
  rule was never approached; renderer, color, DOM, and process-tool rewrites
  are not part of this audit.
- No Knip CI gate was added. Package-injected routes, native framework modules,
  optional peers, CSS, and script callbacks make a generic gate noisy here.
  The existing checks remain the regression gates.
- Deploy workflows keep their explicitly pinned `npx wrangler@4.85.0` commands.
  No unpinned package fetch was found in the active script/hook/deploy chain.
  `TESTING.md` still shows a historical interactive formatter `dlx` example;
  the actual hook and b4push commands use the installed formatter.
- Full root/demo/doc production builds, root asset-fingerprint comparison,
  the 88-HTML-route assertion, browser checks, e2e, and foreign-install checks
  belong to release integration for this run. They were not executed by this
  child audit; no claim of unchanged root `dist` output is made here.

## Verified: frozen installation and existing checks pass

The untouched baseline and final tree both passed
`pnpm install --frozen-lockfile`, `pnpm check` (including the engine build and
346 engine tests), and `pnpm --filter @zudo-sg/doc check`. The final root unit
suite passed **135 files / 1,152 tests**. Markdown formatting and
`git diff --check` also passed.

All 123 emitted engine files retained their baseline names and content hashes.
The SHA-256 of the path-to-content-hash map remained
`5585d5cb14e9e324df1d519df2442035d17079e986a2b12d6b2441a55c32c3da`.
This covers `packages/styleguide/dist`, not the deferred root production build.
