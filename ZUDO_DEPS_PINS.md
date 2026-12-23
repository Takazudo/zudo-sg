# ZUDO_DEPS_PINS

## 2026-12-23 — ZFB 10.1.0, zudo-doc 19.1.4 and zdtp 0.11.5

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 10.1.0 family (gitHead
`95f1089144cc0986dcadd583a4e0f03d01bb9392`, verified on
Takazudo/zudo-front-builder), `@takazudo/zudo-doc` / history-server 19.1.4
(`create-zudo-doc@19.1.4` gitHead
`b4980b22a611e827fda4dbe75adfe13e07271449`, verified on zudolab/zudo-doc)
and `@takazudo/zdtp` 0.11.5. zudo-doc 19.1.4 raises the ZFB family peers to
`^10.1.0`. The published `create-zudo-doc` 19.1.1 → 19.1.4 `templates/` tree
is byte-identical; `dist/scaffold.js` moves pins only, including
`@types/node` `^26.6.12` and the MCP preset's `cf` 1.3.0, which `doc/` does
not use. The three provenance entries below advance to 19.1.4 with nothing
to merge. `tsconfig.base.json` is byte-identical, so the snapshot comments
stay at 19.0.0. The create-zudo-sg starter is regenerated from
`fixtures/engine-host`. No local customizations are re-applied.

## 2026-12-21 — ZFB 10.0.1 and zudo-doc 19.1.1

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 10.0.1 family (gitHead
`c7e16103064266eb0efacfed7afc2e69b9b8ef4b`, verified on
Takazudo/zudo-front-builder) and `@takazudo/zudo-doc` / history-server
19.1.1 (`create-zudo-doc@19.1.1` gitHead
`b0f0fb050e16a83dac27368819f80029cb735ed2`, verified on zudolab/zudo-doc;
`@takazudo/zudo-doc` and history-server publish no gitHead). zdtp stays
0.11.3. zudo-doc 19.1.1 raises the ZFB family peers to `^10.0.1` and adds
opt-in `HtmlPreview` `loading="manual"`; eager loading remains the default,
so this host needs no config change. The published `create-zudo-doc` 19.0.1
→ 19.1.1 `templates/` tree is byte-identical. Scaffold pins move to ZFB
10.0.1, zudo-doc `^19.1.1` and history-server `^19.1.1`, and new standalone
projects exclude `@takazudo/*` from pnpm trust downgrade checks. The three
provenance entries below advance to 19.1.1 with nothing to merge.
`tsconfig.base.json` is byte-identical to 19.0.1, so the snapshot comments
stay at 19.0.0. The create-zudo-sg starter is regenerated from
`fixtures/engine-host`. No local customizations are re-applied.

## 2026-12-20 — zudo-doc 19.0.1

`doc/`, the root host, the fixtures and the generated starter move
`@takazudo/zudo-doc` and history-server from 19.0.0 to the 19.0.1 patch
(zudolab/zudo-doc integration `000578aa8a17f0fdf121daf84c1e17e628f50974`,
tags `zudo-doc-v19.0.1`, `zudo-doc-history-server-19.0.1` and `v19.0.1`). The
ZFB family stays 10.0.0 and zdtp stays 0.11.3. The `create-zudo-doc` 19.0.0 →
19.0.1 change moves only the scaffold zudo-doc/history-server ranges to
`^19.0.1` (`dist/scaffold.js`, its declaration, `package.json` and
`CHANGELOG.md`); `templates/` is unchanged, so the three provenance entries
below advance to 19.0.1 (npm gitHead `000578aa`) with nothing to merge. `tsconfig.base.json` is unchanged. The create-zudo-sg
starter is regenerated from `fixtures/engine-host`.

## 2026-12-19 — zudo-doc 19.0.0 and zdtp 0.11.3

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 19.0.0 and `@takazudo/zdtp` 0.11.3
(`create-zudo-doc@19.0.0` gitHead
`2952bda5b12c5fff50c8075ec0b17a2e702392cd`, verified on zudolab/zudo-doc;
`@takazudo/zudo-doc`, history-server, and `@takazudo/zdtp` publish no
gitHead). The ZFB family stays 10.0.0. The published `create-zudo-doc`
17.1.1 → 19.0.0 tarball leaves `templates/` byte-identical and moves
scaffold pins to zudo-doc `^19.0.0`, history-server `^19.0.0`, ZFB 10.0.0,
and zdtp 0.11.3. The three provenance entries below advance to 19.0.0 with
nothing to merge. `tsconfig.base.json` is byte-identical to 17.1.1, so only
the snapshot comments move to 19.0.0. The starter's `@takazudo/zudo-sg`
range stays `^0.16.1`. The create-zudo-sg starter is regenerated from
`fixtures/engine-host`. No local customizations are re-applied.

## 2026-12-19 — ZFB 10.0.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 10.0.0 family (tag `v10.0.0`, gitHead
`8cc115a00a8d68d8f900dd4fded428ef1ed36cf8`, verified). `@takazudo/zudo-doc`,
history-server, and `@takazudo/zdtp` stay at 17.1.1 and 0.11.2. The
create-zudo-doc provenance entries and the TypeScript snapshot stay at
17.1.1. The starter's `@takazudo/zudo-sg` range stays `^0.16.1`. No scaffold
templates from create-zudo-doc are regenerated and no local customizations
are re-applied. The create-zudo-sg starter is regenerated from
`fixtures/engine-host` so its ZFB pins, `mise.toml`, and release-age
exclusions match 10.0.0. `zfb-adapter-cloudflare` 10.0.0 has no
package-specific changes; this repo does not depend on that adapter.

## 2026-12-19 — zudo-doc 17.1.1

`doc/`, the root host, the fixtures and the generated starter move
`@takazudo/zudo-doc` and history-server from 17.1.0 to the 17.1.1 patch
(`create-zudo-doc@17.1.1` gitHead
`4faababe8e1e042b811454ea79cfddc08635a194`). The ZFB family stays 9.2.0
and zdtp stays 0.11.2. The `create-zudo-doc` 17.1.0 → 17.1.1 tarball changes
only the scaffold zudo-doc/history-server ranges, `package.json` and
`CHANGELOG.md`; `templates/` is unchanged, so the three provenance entries
below advance to 17.1.1 with nothing to merge. `tsconfig.base.json` is
unchanged, so only the snapshot comments move to 17.1.1.

## 2026-12-18 — zudo-doc 17.1.0 and ZFB 9.2.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt published `@takazudo/zudo-doc` and history-server 17.1.0
(`create-zudo-doc@17.1.0` gitHead
`3730b6eac423eb16641bf09b427d79ce27d58bc9`, the zudolab/zudo-doc release
commit; `@takazudo/zudo-doc` and history-server publish no gitHead) and the
ZFB 9.2.0 family (`@takazudo/zfb@9.2.0` gitHead
`15bc27c54522bb0cdec845fda78b142d431a643b`). `@takazudo/zdtp` stays 0.11.2.
The published `create-zudo-doc` 17.0.2 → 17.1.0 tarball changes
`dist/scaffold.js`, `dist/scaffold.d.ts`, `package.json`, and
`CHANGELOG.md` (scaffold pins only). `templates/` is unchanged, so the three
provenance entries below advance to 17.1.0 with nothing to merge.
`tsconfig.base.json` is byte-identical between the 17.0.2 and 17.1.0
tarballs, so only the snapshot comments move to 17.1.0. The starter's
`@takazudo/zudo-sg` range stays `^0.16.0`. The create-zudo-sg starter is
regenerated from `fixtures/engine-host`. No local customizations are
re-applied.

## 2026-12-16 — zudo-doc 17.0.2 and zdtp 0.11.2

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 17.0.2 and `@takazudo/zdtp` 0.11.2
(`create-zudo-doc@17.0.2` gitHead
`a005fa70308a6393b8d6d7c6091d0e2a368c8726`, verified on zudolab/zudo-doc;
`@takazudo/zudo-doc`, history-server, and `@takazudo/zdtp` publish no
gitHead). The ZFB family stays 9.1.0. The published `create-zudo-doc`
17.0.1 → 17.0.2 tarball changes `dist/scaffold.js`, `dist/scaffold.d.ts`,
`package.json`, and `CHANGELOG.md`. `templates/` is unchanged, so the three
provenance entries below advance to 17.0.2 with nothing to merge.
`tsconfig.base.json` is absent from the zudo-doc tarball diff, so only the
snapshot comments move to 17.0.2. The starter's `@takazudo/zudo-sg` range
stays `^0.15.1`. The create-zudo-sg starter is regenerated from
`fixtures/engine-host`. No local customizations are re-applied.

## 2026-12-16 — ZFB 9.1.0, Node.js 26.15.0, and pnpm 12.29.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 9.1.0 family (tag `v9.1.0`, gitHead
`6d2f15d6fb03649d429e295177cbaeec549b7753`, verified). `@takazudo/zudo-doc`,
history-server, and `@takazudo/zdtp` stay at 17.0.1 and 0.11.1. The
create-zudo-doc provenance entries and the TypeScript snapshot stay at
17.0.1. The starter's `@takazudo/zudo-sg` range stays `^0.15.1`. No scaffold
templates from create-zudo-doc are regenerated and no local customizations
are re-applied. The create-zudo-sg starter is regenerated from
`fixtures/engine-host` so its ZFB pins, Node.js engine, pnpm
`packageManager`, and release-age exclusions match 9.1.0 / 26.15.0 /
12.29.0. Host toolchain pins move with that same Node.js and pnpm pair.
`zfb-adapter-cloudflare` 9.1.0 has no package-specific changes; this repo
does not depend on that adapter. Published zfb `dist/config.d.ts` adds
optional wind theme fields only.

## 2026-12-14 — zudo-doc 17.0.1 and zdtp 0.11.1

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 17.0.1 and `@takazudo/zdtp` 0.11.1
(zudolab/zudo-doc `1add3753a4654054834f7903d51eba4978ec4630`;
`create-zudo-doc@17.0.1` and history-server gitHead are that commit;
`@takazudo/zudo-doc` and `@takazudo/zdtp` publish no gitHead). The ZFB family
stays 9.0.3. The published `create-zudo-doc` 17.0.0 → 17.0.1 tarball changes
only `dist/scaffold.js`, `package.json` and `CHANGELOG.md`. `templates/` is
unchanged, so the three provenance entries below advance to 17.0.1 with
nothing to merge. `tsconfig.base.json` is absent from the zudo-doc tarball
diff, so only the snapshot comments move to 17.0.1. The starter's
`@takazudo/zudo-sg` range stays `^0.15.0`. The create-zudo-sg starter is
regenerated from `fixtures/engine-host`.

## 2026-12-14 — ZFB 9.0.3

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 9.0.3 family (tag `v9.0.3`, gitHead
`fda56420b987fdd733ead82927811f9cff2138d9`). `@takazudo/zudo-doc`,
history-server, and `@takazudo/zdtp` stay at 17.0.0 and 0.11.0. The
create-zudo-doc provenance entries and the TypeScript snapshot stay at
17.0.0. The starter's `@takazudo/zudo-sg` range stays `^0.15.0`. No scaffold
templates from create-zudo-doc are regenerated and no local customizations
are re-applied. The create-zudo-sg starter is regenerated from
`fixtures/engine-host` so its ZFB pins and release-age exclusions match
9.0.3. `zfb-adapter-cloudflare` 9.0.3 canonicalizes a symlinked project root
when packaging Build Output; this repo does not depend on that adapter.

## 2026-12-12 — ZFB 9.0.1, zudo-doc 17.0.0 and zdtp 0.11.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 9.0.1 family (tag `v9.0.1`, gitHead
`59f198028f184922a5503f1f372dca933aba0b14`), `@takazudo/zudo-doc` and
history-server 17.0.0 (tag `v17.0.0`, `create-zudo-doc@17.0.0` gitHead
`75c7aec30c0322bc3e0fefa0879ce07502212424`; `@takazudo/zudo-doc` publishes
no gitHead), and `@takazudo/zdtp` 0.11.0 (tag `v0.11.0`). The published
`create-zudo-doc` 16.0.1 → 17.0.0 tarball changes only `dist/` files (the MCP
preset generates `cloudflare.config.ts` and pins `cf` 1.1.0; scaffold pins
move to ZFB 9.0.1 and zdtp 0.11.0). `templates/` is unchanged and `doc/` does
not use the MCP preset, so the three provenance entries below advance to
17.0.0 with nothing to merge. `tsconfig.base.json` is absent from the
zudo-doc tarball diff, so only the snapshot comments move to 17.0.0. No
local customizations are re-applied. The create-zudo-sg starter is
regenerated from `fixtures/engine-host`; its `@takazudo/zudo-sg` range stays
`^0.14.1` until the next engine release.

## 2026-12-09 — zudo-doc 16.0.1 and zdtp 0.10.5

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 16.0.1 and `@takazudo/zdtp` 0.10.5
(zudo-doc #4881, merge `21523d0a66ced335e665e034d288976a04b96b91`;
`create-zudo-doc@16.0.1` gitHead is that commit; `@takazudo/zudo-doc` publishes
no gitHead). The ZFB family stays 8.3.0. The published `create-zudo-doc`
16.0.0 → 16.0.1 tarball changes `dist/scaffold.js` pins (zudo-doc `^16.0.1`,
ZFB 8.3.0, zdtp 0.10.5, Wrangler 4.172.1), a docs host link in
`dist/claude-md-gen.js`, and two Claude skill templates that only retarget
`zudo-doc.takazudomodular.com` to `zudo-doc.zudolab.dev`. `templates/base` is
unchanged. This host's skill forks do not contain those links, so they are
not rewritten. `tsconfig.base.json` is absent from the zudo-doc tarball diff,
so only the snapshot comments move to 16.0.1. The three provenance entries
below advance to 16.0.1. No scaffold templates are regenerated and no local
customizations are re-applied. The starter's `@takazudo/zudo-sg` range stays
`^0.14.0`.

## 2026-12-09 — ZFB 8.3.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 8.3.0 family (tag `v8.3.0`, gitHead
`507aa086aba1e30591b22642d82e36bb1ecc7e90`). `@takazudo/zudo-doc`,
history-server, and `@takazudo/zdtp` stay at 16.0.0 and 0.10.4. The
create-zudo-doc provenance entries and the TypeScript snapshot stay at
16.0.0. The starter's `@takazudo/zudo-sg` range stays `^0.14.0`. No scaffold
templates from create-zudo-doc are regenerated and no local customizations
are re-applied. The create-zudo-sg starter is regenerated from
`fixtures/engine-host` so its ZFB pins and release-age exclusions match
8.3.0.

## 2026-12-08 — zudo-doc 16.0.0

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 16.0.0 (tags `v16.0.0` and
`zudo-doc-v16.0.0`, merge commit
`8c20fc06044bdac06c0bb8e6efdbbbc351c17b43`; `@takazudo/zudo-doc` publishes no
gitHead; `create-zudo-doc@16.0.0` gitHead is that commit). The published
`create-zudo-doc` 15.0.3 and 16.0.0 `templates/` trees are byte-identical.
`dist/scaffold.js` moves pins to zudo-doc and history-server `^16.0.0`, the
ZFB family 8.2.0, optional zdtp 0.10.4, and emits `engines.node`
`>=26.13.1` plus pnpm settings in `pnpm-workspace.yaml`. Those pins are
already the workspace pins. The published `tsconfig.base.json` is
byte-identical to 15.0.3, so only the snapshot comments move to 16.0.0. The
three provenance entries below advance to 16.0.0. No scaffold templates are
regenerated and no local customizations are re-applied.

The tag ID / label split (#4853) removes the `loadTagsForLocale` and
`tagVocabulary` chrome slots. This host's vocabulary is empty and
`tagVocabulary` is off, so those slots are dropped rather than rewritten
onto `tagVocabularyEntries`.

## 2026-12-08 — ZFB 8.2.0 and zdtp 0.10.4

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 8.2.0 family (tag `v8.2.0`, gitHead
`e34612eaadaa249bd390ecbc17a7632c7857042d`) and zdtp 0.10.4 (tag `v0.10.4`,
commit `fe799b61433ce359bb04db7e86e093dba222c86a`; npm publishes no gitHead).
npm `@takazudo/zudo-doc` and history-server are still 15.0.3 (the expected
16.0.0 is not on npm), so the create-zudo-doc provenance entries and the
TypeScript snapshot stay at 15.0.3. The starter's `@takazudo/zudo-sg` range
stays `^0.13.3`. No scaffold templates are regenerated and no local
customizations are re-applied.

## 2026-12-02 — zudo-doc 15.0.3

`doc/`, the root host, the fixtures and the generated starter adopt published
`@takazudo/zudo-doc` and history-server 15.0.3 (tags `v15.0.3` and
`zudo-doc-v15.0.3`, peeled commit
`f7d47ad06eec04f792d45501be843d99f1949d16`; `@takazudo/zudo-doc` publishes no
gitHead). The published `create-zudo-doc` 15.0.2 and 15.0.3 tarballs have
identical `templates/` trees. `dist/scaffold.js` moves pins to zudo-doc
`^15.0.3`, the ZFB family 8.1.4, optional zdtp 0.10.3, and history-server
`^15.0.3`, and generated instructions pass zfb flags with each package
manager's separator. Those pins are already the workspace pins. The published
`tsconfig.base.json` is absent from the tarball diff, so only the snapshot
comments move to 15.0.3. The three provenance entries below advance to
15.0.3. No scaffold templates are regenerated and no local customizations
are re-applied.

## 2026-12-02 — ZFB 8.1.4 and zdtp 0.10.3

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 8.1.4 family (tag `v8.1.4`, gitHead
`2ebf2e0dfe703b638df62b3ded19f5e99a9fa288`) and zdtp 0.10.3 (tag `v0.10.3`,
commit `98bd682fcc6bbcc520cea225243fc73ebb2aff5e`; npm publishes no gitHead).
npm `create-zudo-doc` and `@takazudo/zudo-doc` are still 15.0.2 (15.0.3 is
tagged and not on npm), so the create-zudo-doc provenance entries and the
TypeScript snapshot stay at 15.0.2. No scaffold templates are regenerated
and no local customizations are re-applied.

## 2026-12-01 — ZFB 8.1.2, zudo-doc 15.0.2, and zdtp 0.10.2

The published create-zudo-doc 15.0.1 and 15.0.2 tarballs have identical
`templates/` trees. The scaffold code, declarations, manifest and changelog
changed. The published zudo-doc `tsconfig.base.json` is byte-identical, so
only the provenance comments move. The ZFB npm gitHead is
`51d622e060948a7c48a1adca41a28b5153f0b1ec` ([ZFB publish run](https://github.com/Takazudo/zudo-front-builder/actions/runs/46715024910)).
The zudo-doc suite was published from `9177d6322bc32d17d0084b2e09bd60d2643245e3`
([zudo-doc publish run](https://github.com/zudolab/zudo-doc/actions/runs/46744924768)).

## 2026-11-30 — zfb 8.1.0, zudo-doc 15.0.1, zdtp 0.10.1

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 8.1.0 family (tag `v8.1.0`, gitHead
`6faf79307fcf2216586201958cf8de00c9451cf5`), zudo-doc / history-server
15.0.1 (tag `v15.0.1`, commit `0dc02bad4c448444e52fc83734627150ff2b2edf`;
npm publishes no gitHead) and zdtp 0.10.1. zfb 8.1.0 only adds the opt-in
`injectHeadAssets = false` page export. The `create-zudo-doc` 15.0.0 →
15.0.1 tarball diff is `package.json`, `CHANGELOG.md` and the pins in
`dist/scaffold.js`; no `templates/` file and no `tsconfig.base.json` changed,
so nothing is three-way merged and only the snapshot comments move to 15.0.1.

## 2026-11-29 — zfb 8.0.0, zudo-doc 15.0.0, zdtp 0.10.0

`doc/`, the root host, `apps/demo`, the fixtures and the generated starter
adopt the published ZFB 8.0.0 family (tag `v8.0.0`, gitHead
`1f3bcd4cd5c64118f7b568ac956512e74763fd52`), zudo-doc 15.0.0 (tag `v15.0.0`;
npm publishes no gitHead), history-server 15.0.0, and zdtp 0.10.0. The
create-zudo-doc 15 scaffold pins the same family. Host pages follow that
scaffold: content is read from `ctx.content`, and `pages/_data.ts` plus the
nav-source cache are gone. `tsconfig.base.json` compiler options are
unchanged; snapshot comments move to 15.0.0. No doc-history, MCP, or Wrangler
wiring is added to `doc/`.

## 2026-11-24 — 14.0.0 adopted with zdtp 0.9.10

Compared the published `create-zudo-doc` 13.0.1 and 14.0.0 tarballs. 14.0.0
is tag `v14.0.0`, peeled commit
`30d25a048c5a4b1abdb03b63a1dbb6e8e559b747` (the same commit as
`zudo-doc-v14.0.0`). npm publishes no `gitHead`. No `templates/` file
changed. `dist/scaffold.js` moves pins: zudo-doc and history-server to
`^14.0.0`, the ZFB family and the optional Cloudflare adapter to 7.2.0,
optional zdtp to 0.9.10, and optional MCP Wrangler to 4.167.0. It also
gitignores each `docSources` mount and adds `zudo-doc sources watch` as a
dev sidecar. `doc/` does not enable doc history, MCP or deploy, so
history-server, zdtp and Wrangler are not added there. `doc/package.json`
adopts zudo-doc 14.0.0, `docSources`, the sources watcher, and
`public/doc-sources/` in `.gitignore`. The published `tsconfig.base.json`
is absent from the tarball diff (blob
`f052aebac2b57fd447455490f6d2122a0ba372e4`), so only the snapshot comments
move. The three provenance entries below advance to 14.0.0. The current
TypeScript snapshot paragraph advances to 14.0.0.

## 2026-11-24 — independent ZFB 7.2.0 adoption

`doc/` and the rest of the workspace advance the ZFB package family to
published 7.2.0 (tag `v7.2.0`, commit
`a752204e85426093de9c00304aa35e58dc97ea9e`). npm `create-zudo-doc` is still
13.0.1, so the three create-zudo-doc provenance entries and the TypeScript
snapshot stay at that pin. No scaffold templates are regenerated and no
local customizations are re-applied. zudo-doc and zdtp pins are unchanged
in this adoption.

## 2026-11-19 — 13.0.1 adopted with zdtp 0.9.9

Compared the published `create-zudo-doc` 13.0.0 and 13.0.1 tarballs. 13.0.1
is tag `v13.0.1`, peeled commit
`bc75e37cea1e383518d4cac27df8dcc6eb2b9a8c` (the same commit as
`zudo-doc-v13.0.1`). npm publishes no `gitHead`. No `templates/` file
changed. `dist/scaffold.js` only moves pins: zudo-doc and history-server to
`^13.0.1`, the ZFB family and the optional Cloudflare adapter to 7.1.0,
optional zdtp to 0.9.9, and optional MCP Wrangler to 4.165.0. `doc/` does
not enable doc history, the design-token panel, MCP or deploy, so
history-server, zdtp and Wrangler are not added there. `doc/package.json`
adopts zudo-doc 13.0.1. The published `tsconfig.base.json` is absent from
the tarball diff (blob `f052aebac2b57fd447455490f6d2122a0ba372e4`), so only
the snapshot comments move. The three provenance entries below advance to
13.0.1.

## 2026-11-19 — independent ZFB 7.1.0 adoption

`doc/` and the rest of the workspace advance the ZFB package family to
published 7.1.0 (tag `v7.1.0`, commit
`0cc567875e159f7251f89367cc475096aff5a6a8`). npm `create-zudo-doc` is still
13.0.0, so the three create-zudo-doc provenance entries and the TypeScript
snapshot stay at that pin. No scaffold templates are regenerated and no
local customizations are re-applied. zudo-doc and zdtp pins are unchanged
in this adoption.

## 2026-11-16 — 13.0.0 adopted with ZFB 7.0.0

Compared `packages/create-zudo-doc` at tags `v10.0.3` and `v13.0.0` (peeled
commit `55265affb84bbcff409eae2fde9b13ac6ada591a`, the same commit as
`zudo-doc-v13.0.0`). npm publishes no `gitHead` for these packages. The
published-template comparison is the git tree: `templates/base/` and
`templates/base/scripts/setup-doc-skill.sh` are unchanged. The only Claude
skill template that changes is `zudo-doc-design-system/SKILL.md`, which drops
the find-in-page clause from the `warning` token line. That hunk is adopted
in `.claude/skills/zudo-doc-design-system/SKILL.md`; the local two-token-world
rules stay. Tauri feature templates are removed upstream and were not vendored.
`dist/scaffold` pin moves (ZFB family 7.0.0, zudo-doc `^13.0.0`,
history-server `^13.0.0`, zdtp 0.9.8, Wrangler 4.163.0 for deploy only) are
reflected by adopting ZFB 7.0.0 and zudo-doc 13.0.0 in `doc/package.json`.
`doc/` still leaves doc history, the design-token panel, MCP and deploy off,
so history-server, zdtp and Wrangler are not added. `tsconfig.base.json` blob
`f052aebac2b57fd447455490f6d2122a0ba372e4` is unchanged, so only the snapshot
comments move to 13.0.0. The three provenance entries below advance to 13.0.0.

## 2026-11-11 — 10.0.3 adopted

Compared the published `create-zudo-doc` 10.0.2 and 10.0.3 tarballs; 10.0.3
reports npm gitHead `c7210d5cbb26c3b765271b71c0c8effd01f54995`, the `v10.0.3`
tag. The complete `templates/` tree is byte-identical. `dist/scaffold.js` and
`dist/scaffold.d.ts` move pins only: `ZUDO_DOC_PIN` and history-server to
`^10.0.3`. `doc/` does not enable doc history, so history-server is not added
to `doc/package.json`. The published `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` tarballs differ from 10.0.2 only in
`CHANGELOG.md` and `package.json` (version, and for zudo-doc the history-server
dev pin plus the vitest devDependency). Both changelogs say "No package-specific
changes." Peers and `dist/` are unchanged. `tsconfig.base.json` is absent from
the 10.0.2→10.0.3 tarball diff, so only the local snapshot comments move to
10.0.3. The three provenance entries below advance to 10.0.3.

## 2026-11-11 — 10.0.2 adopted with zdtp 0.9.4

Compared the published `create-zudo-doc` 10.0.1 and 10.0.2 tarballs; 10.0.2
reports npm gitHead `4062ac5c581df130656e2a6bfabe6d680077a594`, the `v10.0.2`
tag. The complete `templates/` tree is byte-identical. `dist/scaffold.js`
moves pins only: `ZUDO_DOC_PIN` and history-server to `^10.0.2`, optional
`zdtp` to `0.9.4`, `docHistory` `diff` to `^8.0.4 || ^9.0.0`, and the
generated `typescript` dependency to `^7.0.2`. `doc/` does not enable doc
history or the design-token panel, so the history-server, diff, and zdtp
pins are not added to `doc/package.json`. The generated `typescript` pin is
not adopted: this workspace keeps the TypeScript 7 `tsc` alias and the
TypeScript 6 compiler-API alias recorded below. `dist/prompts.js` rejects a
missing `@clack/prompts` 1.x value before treating it as a string; that
generator path is not vendored. The published `@takazudo/zudo-doc`
`tsconfig.base.json` is absent from the 10.0.1→10.0.2 tarball diff, so only
the local snapshot comments move to 10.0.2. The three provenance entries
below advance to 10.0.2.

## 2026-11-10 — 10.0.1 adopted

Compared the published `create-zudo-doc` 10.0.0 and 10.0.1 tarballs; 10.0.1
reports npm gitHead `a61351eb54fe500d34fdb3b696f019864959ad9d`, the
`release: v10.0.1` merge. `@takazudo/zudo-doc` and
`@takazudo/zudo-doc-history-server` publish no gitHead. The only
`templates/` change is a comment in `pages/docs/[[...slug]].tsx`: the
generator patch imports `DocHistoryBoundary` as `DocHistory` from
`@takazudo/zudo-doc/doc-history-area`. That comment is adopted in
`doc/pages/docs/[[...slug]].tsx`. The local sentence about
`DesignTokenPanelBootstrap` stays without upstream's extra "server boundary"
words. `dist/scaffold.js` moves the framework/history pins to `^10.0.1` and
clarifies that Wrangler 4.160.0 is an MCP-scaffold pin only. `doc/` enables
neither doc history nor MCP, so `doc/package.json` adopts only the zudo-doc
pin. Help text now says `"default"` aliases Graphite and Classic's slug is
`"classic"`; the root host keeps `themePack: "default"`. The published
`@takazudo/zudo-doc` `tsconfig.base.json` is absent from the 10.0.0→10.0.1
tarball diff, so only the local snapshot comments move to 10.0.1. The three
provenance entries below advance to 10.0.1.

## 2026-11-10 — 10.0.0 adopted with ZFB 6.0.1

Compared the published `create-zudo-doc` 9.1.4 and 10.0.0 tarballs; 10.0.0
reports npm gitHead `70c574747e498c47f35fa9051ab36b0a69ac808d`, the same
commit as `zudo-doc-v10.0.0`. All 29 `templates/` files are byte-identical,
including `scripts/setup-doc-skill.sh` and the Claude skill templates.
`dist/scaffold.js` and `dist/constants.js` move pins (zudo-doc and
history-server `^10.0.0`, the ZFB family `^6.0.1`, zdtp 0.9.3, Wrangler
4.160.0) and rename the Classic theme-pack slug from `default` to
`classic`. An omitted `themePack` in light/dark mode still resolves to
Graphite. `doc/` omits `themePack`, so it keeps Graphite without a config
edit. The root host keeps `themePack: "default"`, which zudo-doc 10 aliases
to Graphite, and does not switch to `classic`. `doc/` does not enable the
deploy feature, so the Wrangler pin is not adopted. 9.1.5 sits between the
two tarballs and only changes doc-history manifest injection for projects
that enable `docHistory`; `doc/` leaves it off, and the 9.1.4→10.0.0
template diff already covers that release's templates. The published
`@takazudo/zudo-doc` `tsconfig.base.json` is byte-identical to 9.1.4, so
only the local snapshot comments move to 10.0.0. The three provenance
entries below advance to 10.0.0.

## 2026-11-07 — 9.1.4 adopted

Compared the published `create-zudo-doc` 9.1.3 and 9.1.4 tarballs; 9.1.4
reports npm gitHead `054c1dabb5810afa24485a5431bce094b14fae21`.
`dist/scaffold.js` only moves the framework/history pins to `^9.1.4`; the
`@takazudo/zudo-doc` 9.1.4 tarball itself changes only its version, its
history-server dev pin and its changelog ("No package-specific changes").
The one template change is `templates/base/scripts/setup-doc-skill.sh`,
which gains worktree-correctness fixes:

- ADOPTED into `doc/scripts/setup-doc-skill.sh`:
  - `REPO_ROOT` is read from `git worktree list --porcelain`, so a checkout
    path containing a space is no longer truncated, with a
    `rev-parse --show-toplevel` fallback when the main entry is bare (#4705).
  - The docs tree is validated and enumerated from the main project dir (the
    tree the docs symlink targets) instead of the running worktree (#4704).
    The fork applies the same main-tree decision to its legacy `docs-ja`
    existence check.
  - `AUTHORING.md` existence is tested against `MAIN_PROJECT_DIR` (#4698).
  - New tests cover each of these.
- NOT adopted: the `LOCALE_PRESENT` locale-map unification (#4047/#4702).
  It has no effect here because this fork has no config-driven locale-map
  arrays.

The documented divergences (`doc-wisdom` name, non-destructive
`ensure_symlink`) are unchanged. The `templates/` claude-skills tree and the
published framework base TypeScript config are byte-identical to 9.1.3. The
three provenance entries below advance to 9.1.4, and only the local snapshot
comments move.

## 2026-11-06 — 9.1.3 adopted with ZFB 5.2.2

Compared the published `create-zudo-doc` 9.1.2 and 9.1.3 tarballs; 9.1.3
reports npm gitHead `dee47852d9c12500b2dacf7a4d2a1d6bb0a8ecf5`.
`dist/scaffold.js` moves the framework/history pins to `^9.1.3`, the ZFB
family and Cloudflare adapter to 5.2.2, and optional MCP Wrangler to
4.158.0 (`doc/` has no MCP feature). Unlike the last few releases, this one
changes the generator and templates:

- New `dist/authoring-gen.js` emits an `AUTHORING.md` editorial policy plus
  `AGENTS.md` / `README.md` entry points, and the generated `CLAUDE.md`
  gains a "Documentation structure" section. NOT adopted into `doc/`: the
  policy's readers/scope/categories need project-specific editorial content
  rather than scaffold defaults. Open follow-up.
- `templates/base/scripts/setup-doc-skill.sh` Update mode gains a placement
  check (`POLICY_STEP` + four placement questions). ADOPTED verbatim into
  `doc/scripts/setup-doc-skill.sh`. Without `AUTHORING.md` it falls back to
  "the policy the instruction files name"; `doc/` names none yet, so Update
  mode treats category boundaries as undecided and relies on the four
  questions until the `AUTHORING.md` follow-up lands. The existing deliberate
  divergences recorded below are unchanged.
- `templates/features/claudeSkillsWriting/.../zudo-doc-writing/SKILL.md`
  changes; `doc/` does not use that feature, so nothing is copied.

The three provenance entries below advance to 9.1.3. The published
framework base TypeScript config is byte-identical to 9.1.2; only its local
snapshot comments advance.

## 2026-11-03 — 9.1.2 adopted

Compared the published `create-zudo-doc` 9.1.1 and 9.1.2 tarballs; 9.1.2
reports npm gitHead `4b5b54e3e0f383cfbf1e7b6038c6b65ee7c5f9d2`.
The complete `templates/` tree is byte-identical. `dist/scaffold.js` and
its declaration move the framework/history pins to `^9.1.2`, the ZFB
family to 5.2.0, and optional MCP Wrangler to 4.157.0. `doc/` has no MCP
feature, and already adopted ZFB 5.2.0. No local template customizations
need merging. The three provenance entries below advance to 9.1.2.
The published framework base TypeScript config is also byte-identical to
9.1.1; only its local snapshot comments advance.

## 2026-11-03 — independent ZFB 5.2.0 adoption

`doc/` advances its ZFB package family to published 5.2.0. The three
create-zudo-doc provenance entries and the TypeScript snapshot remain at
published 9.1.1; no newer zudo-doc scaffold is adopted in this change.
Local scaffold customizations and historical receipts remain intact.

## 2026-10-30 — 9.1.1 adopted

Compared the published `create-zudo-doc` 9.1.0 and 9.1.1 tarballs (9.1.1
gitHead `81e0e97f6a11185202e63a647a55df3e0cffc50a`). No `templates/` file
changed. `dist/scaffold.js` only moves pins: zudo-doc and history-server go
to `^9.1.1`, and `wrangler` goes to 4.156.0 (the optional `mcp` feature,
which `doc/` does not enable). The three entries below advance to 9.1.1.
`doc/package.json` adopts the zudo-doc pin. The published
`tsconfig.base.json` did not change, so only its provenance comments move.

## 2026-10-28 — 9.1.0 adopted

Compared the published `create-zudo-doc` 9.0.0 and 9.1.0 tarballs (9.1.0
gitHead `f264a9331025cc7a94ce1bb4def1c5d8b8ffaf29`). The only `templates/`
change is `features/claudeSkillsWriting/files/.claude/skills/zudo-doc-writing/SKILL.md`;
`doc/` does not use that feature, so nothing is copied. `dist/scaffold.js`
only moves pins: zudo-doc and history-server go to `^9.1.0`, `zdtp` to 0.9.0
(an optional feature `doc/` does not enable; the workspace adopts 0.9.0 in
#1034), `wrangler` to 4.154.0 and `fs-extra` to
`^11.4.1`. The three entries below advance to 9.1.0. `doc/package.json`
adopts the zudo-doc pin. The published `tsconfig.base.json` is byte-identical
to 9.0.0, so the tsconfig snapshot reconciliation is a no-op. Only its
provenance comments move.

## 2026-10-27 — 9.0.0 adopted with zfb 5.1.5

Compared the published `create-zudo-doc` 8.1.0 and 9.0.0 tarballs (9.0.0
gitHead `cdd791982e811e23584702748aa95fc8914b5c36`). No `templates/` file
changed. `dist/scaffold.js` moves pins: zudo-doc and history-server go to
`^9.0.0`, the zfb family and `zfb-adapter-cloudflare` go to 5.1.5, `zdtp` to
0.8.7 and `wrangler` to 4.153.0 (both optional features). The generator's only
behavioural change is the theme pack: Graphite is the new pre-selected choice,
and `themePack` is now emitted only when it differs from what an omitted
`themePack` resolves to (Graphite in light/dark mode). A default scaffold
therefore omits `themePack`, exactly like `doc/zfb.config.ts`, so `doc/`
adopts the pins and takes Graphite without a config change. The three entries
below advance to 9.0.0. The published `tsconfig.base.json` is byte-identical
to 8.1.0, so the tsconfig snapshot reconciliation is a no-op. Only its
provenance comments move.

## 2026-10-25 — 8.1.0 adopted with zfb 5.1.2 (#1028)

Compared the published `create-zudo-doc` 8.0.0 and 8.1.0 tarballs (8.1.0
gitHead `7fbadb9f23ab526dbc5e33ca5e82eafd2c944cc5`). No `templates/` file
changed. `dist/scaffold.js` only moves pins: zudo-doc and history-server go to
`^8.1.0`, and the zfb family and `zfb-adapter-cloudflare` go to 5.1.2. The
three entries below advance to 8.1.0. `doc/package.json` adopts the pins. The
published `tsconfig.base.json` is byte-identical to 8.0.0, so the tsconfig
snapshot reconciliation is a no-op. Only its provenance comments move.

## 2026-10-24 — 8.0.0 adopted with zfb 5.0.1; doc 6 lane retired

Compared the published `create-zudo-doc` 7.0.0, 7.1.0 and 8.0.0 tarballs
(8.0.0 gitHead `1e6fb670d2eed2b7d84ea66e87bf947001142c0e`). No `templates/`
file changed in either release. `dist/scaffold.js` only moves pins: zudo-doc
and history-server go to `^8.0.0`, the zfb family and `zfb-adapter-cloudflare`
go to 5.0.1, `wrangler` goes to 4.152.0 and the MCP SDK to 1.32.2 (both
optional features). It also drops the emitted `engines.node` upper cap
(`>=24`). The three entries below advance to 8.0.0. `doc/package.json` adopts
the pins and `engines.node` `>=24`. The published `tsconfig.base.json` is
byte-identical to 7.0.0, so the tsconfig snapshot reconciliation is a no-op;
only its provenance comments move.

`doc/src/styles/global.css` drops its table-cell `overflow-wrap: break-word`
override, because zudo-doc 7.1.0 fixed it upstream (zudolab/zudo-doc#4594).

**The `fixtures/descriptor-host` doc 6 lane is retired** (ADR §13, 2026-10-24
amendment). zudo-doc 8 requires zfb 5, and zfb 5 requires Node 24. The fixture
moves to zudo-doc 8.0.0, zfb 5.0.1 and KaTeX 0.19 with everything else. A
`/dev-bump-zudo-deps` row for it is now an ordinary bump. The historical notes
below describe the retired lane.

## 2026-10-19 — 7.0.0 adopted, descriptor-host kept on 6.2.0 (#1019)

Re-compared the published `create-zudo-doc` 6.2.0 and 7.0.0 tarballs (tags
`v6.2.0` = `6542b8300f4a554247563a3bac53e415a63ded51`, `v7.0.0` =
`82049856397927077c5288465db34e44d0939260`). All 29 `templates/` files are
byte-identical again. Scaffold logic (`dist/scaffold.js`) changes only:
`ZUDO_DOC_PIN` and history-server `^7.0.0`; zfb family 4.5.2;
`zfb-adapter-cloudflare` 4.5.2 and `wrangler` 4.151.0 (deploy feature only);
the emitted `engines.node` `>=24 <25`; and the generated starter's
"Node.js 24 LTS" requirement line. The three entries below advance to 7.0.0.
`doc/` adopts zudo-doc 7.0.0 and `engines.node` `>=24 <25`. It already runs zfb
4.5.3. Its other customizations are unchanged. It gains no history-server,
Cloudflare adapter, `wrangler` dependency or newly enabled optional feature.

**Intentional exception: `fixtures/descriptor-host` stays on
`@takazudo/zudo-doc` 6.2.0 + KaTeX 0.16.x.** It is the doc 6 / Node 22
compat lane for the engine's `^6.2.0 || ^7.0.0` peer window (ADR §13,
2026-10-19). A generic `/dev-bump-zudo-deps` run reports it as a `bump` row.
Revert that row by hand. `scripts/descriptor-host-compat-lane.mjs` fails a
unit test and `verify:descriptor-host-install` if it moves. Limitation:
descriptor-host disables the in-engine preview and `/tokens` routes. The lane
proves descriptor-mode compatibility on doc 6, not every engine mode.

## 2026-10-15 release review — 7.0.0 held

Compared published `create-zudo-doc` 6.2.0 and 7.0.0 tarballs (release
`82049856397927077c5288465db34e44d0939260`). All 29 files under
`templates/` are byte-identical, including the base tsconfig, setup script
and Claude skills. The published zudo-doc base tsconfig is also unchanged.
All three entries retain their reconciled 6.2.0 pins and local customizations.

The 7.0.0 generator changes dependency pins and emits `engines.node: ">=24 <25"`;
zudo-doc 7 also drops Node 22 and raises the KaTeX peer to
`^0.18.2 || ^0.19.0`. These runtime/peer migrations are held to preserve this
task's Node 22 consumer contract. No 7.0.0 generator or shipping dependency
was adopted. The compatible ZFB family independently advances to 4.5.2.

## Regenerating a create-zudo-doc reference

Every entry below is synced by generating a reference scaffold and three-way merging it
against `doc/`. These properties of that generator are not recoverable from this repo:

- **The destination may be a path from 5.19.0 onward, but not before.** 5.19.0 made the
  positional argument a destination and derives the project name from its final segment, so
  `<scratch>/ref-doc` works; 5.18.2 and earlier reject it with "Project name must start with a
  lowercase letter or digit…", so `cd` into the scratch directory first whenever the OLD pin is
  the older CLI. Either way the final segment must itself be a valid package name — `refDoc`
  fails on the uppercase letter.
- **Prefer diffing the published `templates/` tree over generating two scaffolds.** Running the
  generator in a non-TTY agent shell is unreliable: `@clack/prompts` opens a TTY and aborts with
  `SystemError [ERR_TTY_INIT_FAILED]: uv_tty_init returned EINVAL` on some stdio shapes, which
  looks exactly like a bad flag but is not. The template delta — the only thing this entry
  tracks — is recoverable straight from npm and is exact:

  ```sh
  for v in <old> <new>; do
    mkdir -p "p$v" && (cd "p$v" && curl -sL "$(npm view create-zudo-doc@$v dist.tarball)" | tar xz)
  done
  diff -r "p<old>/package/templates" "p<new>/package/templates"
  ```

  Fall back to generating scaffolds only when a *rendered* difference (one the templates express
  conditionally on flags) is actually in question.
- **Generate the OLD pin and the NEW pin with the same explicit flag set, mirroring
  `doc/`'s actual feature set — never bare `--yes` for both.** The bare `--yes` defaults
  move between releases (5.18.2 turns on docHistory, assetViewer, llmsTxt, sidebarResizer,
  sidebarToggle and tocToggle, which 5.16.1 left off), so a default-vs-default diff invents
  a `doc-history-server` dependency, `run-parallel` dev scripts and a `DocHistory` chrome
  binding that have nothing to do with the version delta. The CLI flag surface itself was
  identical across 5.16.1 → 5.18.2 (verified by diffing `--help`), which is what makes the
  flag-matched comparison valid. 5.19.0's `--help` diff is confined to the destination
  argument — `[project-name]` became `[destination]`, `--name` is now documented as an
  override of the name derived from the final segment — so every feature flag still matches
  and the comparison stays valid across that boundary too.

Run once per version, then diff `a<old>` against `a<new>` to isolate the template delta:

```sh
cd <scratch>
pnpm dlx create-zudo-doc@<ver> a<ver> --yes --pm pnpm --no-install --no-git \
  --lang en --search --sidebar-filter --claude-resources --claude-skills \
  --skill-symlinker --llms-txt --image-enlarge --dynamic-page-transition \
  --no-codex-resources --no-claude-skills-writing --no-design-token-panel \
  --no-theme-pack-switcher --no-sidebar-resizer --no-sidebar-toggle \
  --no-toc-toggle --no-versioning --no-doc-history --no-body-foot-util \
  --no-tauri --no-tauri-dev --no-footer-nav-group --no-asset-viewer \
  --no-footer-copyright --no-changelog --no-tag-governance --no-doc-tags \
  --no-footer-taglist --no-noindex --no-i18n
```

## create-zudo-doc

- repo: zudolab/zudo-doc
- what: generated doc-site scaffold (doc/), customized
- files: doc/tsconfig.json, doc/pages/, doc/src/styles/global.css, doc/package.json, doc/.zudo-doc.json, doc/.gitignore
- source: packages/create-zudo-doc/templates/base/, packages/create-zudo-doc/src/scaffold.ts
- track: releases
- pinned: b4980b22a611e827fda4dbe75adfe13e07271449 (create-zudo-doc 19.1.4; npm gitHead)
- updated: 2026-12-21
- sync: cd <scratch> && pnpm dlx create-zudo-doc@<ver> a<ver> …  # bare dir name, not a path; use the flag set in "Regenerating a create-zudo-doc reference" above for BOTH the old and the new pin, then three-way merge
- notes: local customizations to re-apply: `zfb.config.ts` site settings, `.htmlvalidate.json`, `wrangler.toml`, `DELETION_LEDGER.md`, the `check:html` script + `html-validate` devDep, `scripts/run-b4push.sh`, and `--strict-plain-css-imports` on the build script. All eight verified present after the 5.18.2 merge. No scaffold dependency required restoration at 5.18.2 either; the only dependency delta runs the other way — 5.16.1 shipped `@takazudo/zdtp` unconditionally, 5.18.2 ships it only when `designTokenPanel` is enabled, which `doc/` does not enable. `@takazudo/zdtp` and its now-dead `gen:z-index`/`check:z-index` scripts (wired to a `doc/src/config/z-index-tokens.ts` that never existed) were removed from `doc/package.json` and the root lockfile regenerated (`a88ec37`, #561/#565) — this was inert-dependency cleanup, not a scaffold-alignment merge. `doc/tsconfig.json`, `doc/pages/`, and `doc/src/styles/global.css` are now byte-identical to the 5.18.2 reference scaffold. At 5.19.0 there is nothing further to merge: `create-zudo-doc`'s published `templates/` tree is byte-identical to 5.18.2's (verified by diffing the two npm tarballs), and the release changes only CLI argument parsing — the positional argument became a destination path.

  At 5.19.1, only `src/scaffold.ts` dependency pins changed (`@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` 2.16.0, `@takazudo/zudo-doc` ^5.19.1, and `@takazudo/zdtp` 0.5.2 when Design Token Panel is enabled); the published `templates/` tree is byte-identical (verified by the 5.19.0/5.19.1 npm tarball diff), and `doc/package.json` already carries the 2.16.0 pins from this bump, so there is nothing to three-way merge.

  At 5.21.0, the published 5.19.1 → 5.21.0 `templates/` diff changes only `scripts/check-links.js` and `scripts/setup-doc-skill.sh`. The link checker is not vendored here; the root owns `scripts/check-links.mjs`. Adopted the zudo-doc 5.21.0 dependency pin in `doc/package.json`. No setup-script delta applies to the local fork (see its entry below), and no other scaffold template changed.

  At 5.22.0, the published `templates/` tree is byte-identical to 5.21.0's (verified by diffing the two npm tarballs); only `src/scaffold.ts`'s `@takazudo/zudo-doc-history-server` pin moved to `^5.22.0`. Nothing to three-way merge.

  At 5.24.0, the published `templates/` tree remains byte-identical to 5.22.0's (re-verified by diffing the two npm tarballs). `dist/scaffold.js` only moves pins (`ZUDO_DOC_PIN ^5.24.0`, zdtp 0.8.0, and history-server `^5.24.0`) and adds a `check:images` script, which is adopted in `doc/package.json`.

  At 5.25.0, the published `templates/` tree changes only `scripts/check-links.js` — see the "check-links.mjs" judgement call below. `dist/scaffold.js` (no `src/scaffold.ts` in this tarball; compared the built file directly) moves pins (`ZUDO_DOC_PIN ^5.25.0`, zfb family `2.18.0`, history-server `^5.25.0`) and drops `katex`/`diff` from the unconditional base-deps block — `katex` is gone entirely (zudo-doc now loads it via a rejection-handled dynamic import, #4206/#4209, so a scaffold no longer needs to carry it even though `math` isn't a create-zudo-doc feature) and `diff` moves from unconditional to gated on `docHistory` alone (the doc-history Compare view's `import("diff")` is now rejection-handled too, so an `assetViewer`-only or `docHistory`-off project no longer needs it). `doc/` does not enable `docHistory`, `assetViewer`, or `math`, so neither dep was ever installed here — no `doc/package.json` change follows from this. Also drops the `.zudo-doc/` line from the scaffold's generated `.gitignore` block; #708 owns applying that removal to the repo's own `doc/.gitignore`, this entry only records that the scaffold source changed. `doc/package.json` already carries the 5.25.0 zfb-family/zudo-doc pins from the sibling deps-bump commit (`b317a58`), so nothing further to adopt here.
  `siteTreeNavSecondary` is adopted in `doc/` only (the root home is custom and does not read it); zfb-free asset-viewer subpaths are deliberately not adopted because there is no consumer, and `assetViewer` is off on both hosts.

  At 5.26.0, the published `templates/` tree is byte-identical to 5.25.0's. `dist/scaffold.js` only updates zudo-doc/history-server to 5.26.0 and the zfb family to 2.19.0. The workspace already uses zfb 2.19.0; the zudo-doc dependency update is adopted in `doc/package.json`. No template merge is needed, and local customizations remain intact. Root/doc checks and builds passed.

  At 5.26.2, the published `templates/` tree is byte-identical to 5.26.0's. `dist/scaffold.js` only updates zudo-doc/history-server to 5.26.2 and the zfb family to 2.20.0. Those dependency pins are adopted across the workspace and starter template; no scaffold merge is needed, and local customizations remain intact. The full pre-push gate and packed-initializer foreign-host verification passed.

  **check-links.mjs judgement call (5.25.0, #709):** the template's `scripts/check-links.js`
  5.25.0 fix addresses an MDX id-scan defect — an escaped `\<` in prose could start a fake tag
  whose `MDX_ID_ATTRIBUTE_RUN` then let a prose apostrophe be read as a quoted attribute value
  that crossed a blank line and swallowed a later element's real `id="…"`, so a valid anchor got
  reported broken. This root's `scripts/check-links.mjs` does **not** share the defect, verified
  with a fixture rather than by inspection alone: `dist/index.html` was written with the exact
  upstream failure shape (`<p>… an escaped \<em&gt; that must not start a fake tag.</p>`, a blank
  line, then `<div id="target-id">` and `<a href="#target-id">`), run through the real
  `scripts/check-links.mjs` (`node scripts/check-links.mjs` in a throwaway sandbox with only that
  file under `dist/`), and it exited 0 / "No broken internal links found." Root cause of the
  non-reproduction: upstream's checker runs a second pass over raw `.mdx`/`.md` source
  (`checkMdxLinks` → `extractStaticMdxIds`) that builds a set of valid static ids to validate
  `href="#…"` fragments against; this root's scanner has no such pass at all — it only scans
  built `dist/**/*.html` for `href`/`src` targets and resolves them to files
  (`extractInternalLinks` / `resolveDistPath`), and explicitly skips every `#`-prefixed href
  before resolution (`scripts/check-links.mjs:113`, also covered by the existing
  "skips external, mailto, data, and fragment links" test in
  `scripts/__tests__/check-links.test.ts`). With no MDX-id-scanning code path and no fragment
  validation of any kind, the precondition for the upstream defect does not exist here. Verdict:
  **no-op — no code changed**, and no new regression test was added since there is no reachable
  defect to guard against (the existing fragment-skip test already covers the relevant boundary).

  At 5.27.0, the published `scripts/check-links.js` now uses
  `extractAllHeadingIds`; it does not apply to this repo's HTML-only
  `scripts/check-links.mjs`. zudo-doc now stages installed route sources under
  `.zudo-doc/routes-src`, so the generated ignore is restored in the root,
  docs host, and foreign fixture. No optional scaffold features were enabled.

  At 5.28.0, the published `templates/` tree is byte-identical to 5.27.0's (verified by diffing
  the two npm tarballs). `dist/scaffold.js` only moves pins (`ZUDO_DOC_PIN ^5.28.0`, zfb family
  `2.21.1`, zdtp `0.8.5`, history-server `^5.28.0`); the workspace already carries the zfb/zdtp
  pins, and the zudo-doc/history-server 5.28.0 pins are adopted. Nothing to three-way merge.

  At 6.0.0, the 5.28.0 → 6.0.0 `templates/` diff changes five files: base `tsconfig.json`
  paths, base `src/styles/global.css`, base and i18n `[[...slug]].tsx`, and the
  `zudo-doc-design-system` skill template (the local merge is recorded in the
  "create-zudo-doc (claude skills)" entry below). The
  `setup-doc-skill.sh` template and other skill templates are unchanged. Scaffold dependencies
  now use zfb 4.3.1 and zudo-doc `^6.0.0`, with no Preact dependency.

  At 6.1.1, all 29 published template files are byte-identical to 6.0.0.
  Scaffold dependency logic moves the emitted doc and history-server pins to
  `^6.1.1` and the zfb family pins to 4.3.3. `doc/package.json` adopts
  zudo-doc 6.1.1 and zfb, zfb-runtime, and zfb-md-wasm 4.3.3. `doc/` still
  does not enable doc history, so history-server is not added. Local
  customizations stay in place.

  At 6.2.0, compared all 29 published templates and scaffold logic against
  6.1.1. Only `templates/base/tsconfig.json` changes: remove `baseUrl` and
  make `@/*` explicitly relative. The owned doc snapshot already has both
  properties, so this is a verified no-op. Scaffold pins move to zfb 4.5.0
  and zudo-doc/history-server 6.2.0; consumed pins are adopted, while doc
  history and MCP remain disabled. The MCP-only Wrangler change does not
  apply. Settings, strict CSS imports, validators, deletion ledger, deployment
  configuration and local scripts remain intact. Root/doc checks, builds and
  link checks pass.

  At 7.0.0, all 29 published templates are byte-identical to 6.2.0. Scaffold
  logic moves the doc/history-server pins to `^7.0.0` and the zfb family to
  4.5.2. It emits `engines.node` `>=24 <25`. The Cloudflare adapter/`wrangler`
  pins move only for the deploy feature. `doc/package.json` adopts zudo-doc
  7.0.0 and `>=24 <25`. It keeps its newer zfb 4.5.3. It gains no
  history-server, adapter or `wrangler` dependency, because doc history, MCP
  and the deploy feature stay disabled. Site settings, strict CSS imports,
  validators, `wrangler.toml`, `DELETION_LEDGER.md` and `scripts/run-b4push.sh`
  remain intact. Doc check and build pass.

## create-zudo-doc (setup-doc-skill.sh)

- repo: zudolab/zudo-doc
- what: generated doc skill setup script, customized
- files: doc/scripts/setup-doc-skill.sh
- source: packages/create-zudo-doc/templates/base/scripts/setup-doc-skill.sh
- track: releases
- pinned: b4980b22a611e827fda4dbe75adfe13e07271449 (create-zudo-doc 19.1.4; npm gitHead)
- updated: 2026-12-21
- sync: cd <scratch> && pnpm dlx create-zudo-doc@<ver> a<ver> …  # same flag set as above; inspect the generated script, then three-way merge
- notes: ADOPTED at 9.1.4: the porcelain `REPO_ROOT` with its bare-main fallback, main-tree docs enumeration and main-tree `AUTHORING.md` check. The `LOCALE_PRESENT` unification was not adopted because this fork has no locale-map arrays (see the 2026-11-07 entry). ADOPTED at 9.1.3: Update mode's `POLICY_STEP` placement check, verbatim (see the 2026-11-06 entry). Otherwise deliberately NOT fully synced, re-examined against the 5.19.0 generated script. Still-valid reasons: the host pins the stable "doc-wisdom" skill name (upstream derives `<projectName>-wisdom` from `@zudo-sg/doc`, which fails the script's own skill-name validation and would break user-level links), and upstream's config-driven locale map stays inert because `doc/zfb.config.ts` declares no `locales`. NO LONGER a divergence: the nested-workspace `REPO_ROOT` / `PROJECT_PREFIX` resolution is now identical upstream (removed during #548). ADOPTED (#551/#565): `ensure_symlink` now matches upstream's non-destructive posture — it replaces its own prior symlink (including a broken one) but refuses and exits 1 rather than `rm -rf`-ing a real file or directory sitting at a link target. Verified against a temporary fixture with `HOME` overridden, never against the real global skills directory. Upstream-only at 5.19.0 and still NOT adopted here (lower-value, unrelated to safety): `...zudoDoc({})` spread-aware top-level setting detection, and a "no explicit locale settings found" stderr note. The published `templates/` tree is otherwise byte-identical to 5.18.2's, so no other divergence changed. These two remaining follow-ups stay open.

  At 5.19.1, only `src/scaffold.ts` dependency pins changed (`@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` 2.16.0, `@takazudo/zudo-doc` ^5.19.1, and `@takazudo/zdtp` 0.5.2 when Design Token Panel is enabled); the published `templates/` tree is byte-identical (verified by the 5.19.0/5.19.1 npm tarball diff), and `doc/package.json` already carries the 2.16.0 pins from this bump, so there is nothing to three-way merge.

  At 5.21.0, the published 5.19.1 → 5.21.0 `templates/` diff changes only `scripts/check-links.js` (not vendored; root owns `scripts/check-links.mjs`) and `scripts/setup-doc-skill.sh`. No new script changes were adopted: moving `REPO_DOCS_DIR` after config parsing and wrapping the node heredoc in a function do not apply because this fork has no config parser; the locale-array guards and locale-directory guidance checks do not apply because it has no locale-map arrays. Existing legacy-array loops already have length guards. Retained the stable `doc-wisdom` name, inert locale map, fixed docs path, and non-destructive `ensure_symlink`. Validation uses the local bash test suite; bash 3.2 compatibility is not claimed.

  At 5.22.0, the published `templates/` tree is byte-identical to 5.21.0's (verified by diffing the two npm tarballs); only `src/scaffold.ts`'s `@takazudo/zudo-doc-history-server` pin moved to `^5.22.0`. Nothing to three-way merge.

  At 5.24.0, the published `templates/` tree remains byte-identical to 5.22.0's (re-verified by diffing the two npm tarballs). `dist/scaffold.js` only moves pins (`ZUDO_DOC_PIN ^5.24.0`, zdtp 0.8.0, and history-server `^5.24.0`) and adds a `check:images` script, which is adopted in `doc/package.json`.

  At 5.25.0, the published 5.24.0 → 5.25.0 `templates/` diff touches only `scripts/check-links.js` (not vendored; root owns `scripts/check-links.mjs` — see its entry above for the judgement call). `scripts/setup-doc-skill.sh` is unchanged, so no new script delta to adopt or reject.

  At 5.26.0, the published setup-script template is unchanged from 5.25.0. No merge is needed; the documented customizations and unknown original provenance remain unchanged.

  At 5.26.2, the published setup-script template is unchanged from 5.26.0. No merge is needed; the documented customizations and unknown original provenance remain unchanged.

  At 5.27.0, the published setup-script template is unchanged; the documented
  project-specific edits remain intact.

  At 5.28.0, the published setup-script template is unchanged from 5.27.0. No merge is needed.

  At 6.1.1, the published setup-script template is byte-identical to 6.0.0.
  No merge is needed. The scaffold's emitted dependency pins move; this script
  does not.

  At 6.2.0, the published setup-script template is byte-identical to 6.1.1.
  Verified no-op: the local doc-wisdom name, disabled locale behavior and
  non-destructive symlink handling remain unchanged. No global symlink script
  was run.

  At 7.0.0, the published setup-script template is byte-identical to 6.2.0.
  Verified no-op; the doc-wisdom name, inert locale map and non-destructive
  `ensure_symlink` are unchanged. No symlink script was run.

## create-zudo-doc (claude skills)

- repo: zudolab/zudo-doc
- what: generated Claude Code skills, customized
- files: .claude/skills/zudo-doc-design-system/, .claude/skills/zudo-doc-version-bump/ (customized); .claude/skills/zudo-doc-translate/ (upstream-identical, tracked here only for completeness)
- source: packages/create-zudo-doc/templates/features/claudeSkills/files/.claude/skills/
- track: releases
- pinned: b4980b22a611e827fda4dbe75adfe13e07271449 (create-zudo-doc 19.1.4; npm gitHead)
- updated: 2026-12-21
- sync: cd <scratch> && pnpm dlx create-zudo-doc@<ver> a<ver> …  # same flag set as above; inspect the generated skills, then three-way merge
- notes: only design-system and version-bump are deliberate forks; re-examined against the 5.19.0 generated skills — the three templates are byte-identical between 5.16.1 and 5.19.0, so there is nothing new upstream to merge into either. Confirmed project rules: design-system carries the two token worlds + accent budget; version-bump is adapted for no `scripts/version-bump.sh`, a single changelog `index.mdx`, and no JA locale (`locales: {}`). `zudo-doc-translate` is NO LONGER a fork (#562, `3501b62`): the stale pre-generalization copy that described `src/content/docs-ja/` and `src/config/settings.ts` (neither of which exists here) was replaced verbatim with the current upstream `create-zudo-doc@5.19.0` template, which is already locale-agnostic (reads the project's own `zfb.config.ts` `locales` map instead of assuming En/Ja) and needs no project-specific delta because this project has i18n fully disabled. It is now upstream-identical with zero customizations, so there is nothing to sync or merge for it going forward. One known gap is accepted rather than fixed: the template tells the reader to read `defaultLocale`, `locales`, and `docsDir` from the `zudoDoc({...})` call in `zfb.config.ts`, but this project has no `zudoDoc(` call at all (`zfb.config.ts` builds `zudoDocPreset({ settings: presetSettings })`) and keeps those keys in `src/config/settings.ts`. It stays inert while `locales` is `{}` — either file leads to "no locales configured, nothing to translate" — but the skill must be re-forked, or the pointer fixed upstream, before i18n is enabled here.
  At 5.19.1, only `src/scaffold.ts` dependency pins changed (`@takazudo/zfb`, `@takazudo/zfb-runtime`, `@takazudo/zfb-md-wasm` 2.16.0, `@takazudo/zudo-doc` ^5.19.1, and `@takazudo/zdtp` 0.5.2 when Design Token Panel is enabled); the published `templates/` tree is byte-identical (verified by the 5.19.0/5.19.1 npm tarball diff), and `doc/package.json` already carries the 2.16.0 pins from this bump, so there is nothing to three-way merge.

  At 5.21.0, the published 5.19.1 → 5.21.0 `templates/` diff changes only `scripts/check-links.js` (not vendored; root owns `scripts/check-links.mjs`) and `scripts/setup-doc-skill.sh`. The Claude skill templates are unchanged, so there are no skill deltas to adopt. The setup-script changes are not applicable to the local fork: no config parser or locale-map arrays, with legacy-array guards already present (see its entry above). Existing skill customizations remain in place.

  At 5.22.0, the published `templates/` tree is byte-identical to 5.21.0's (verified by diffing the two npm tarballs); only `src/scaffold.ts`'s `@takazudo/zudo-doc-history-server` pin moved to `^5.22.0`. Nothing to three-way merge.

  At 5.24.0, the published `templates/` tree remains byte-identical to 5.22.0's (re-verified by diffing the two npm tarballs). `dist/scaffold.js` only moves pins (`ZUDO_DOC_PIN ^5.24.0`, zdtp 0.8.0, and history-server `^5.24.0`) and adds a `check:images` script, which is adopted in `doc/package.json`.

  At 5.25.0, the published 5.24.0 → 5.25.0 `templates/` diff touches only `scripts/check-links.js` (not vendored; root owns `scripts/check-links.mjs`). The Claude skill templates are unchanged, so there are no skill deltas to adopt.

  At 5.26.0, the published Claude skill templates are unchanged from 5.25.0. No merge is needed; the documented customizations and unknown original provenance remain unchanged.

  At 5.26.2, the published Claude skill templates are unchanged from 5.26.0. No merge is needed; the documented customizations and unknown original provenance remain unchanged.

  At 5.27.0, the published Claude skill templates are unchanged from 5.26.2. No merge is needed; the documented customizations and unknown original provenance remain unchanged.

  At 5.28.0, the published Claude skill templates are unchanged from 5.27.0. No merge is needed.

  At 6.0.0, the published `zudo-doc-design-system` template changes utility
  terminology to zudo-wind, reads token values from `:root` properties, adds a
  CSS pipeline section for `@layer zw-reset, zd-flow` and top-level `wind`
  configuration, and changes its component runtime guidance to zudo-react.
  Three-way merged those hunks into this project fork: the local two-token-world
  model, accent budget, border ladder, and component-specific rules remain, while
  root utility mappings now point to `zfb.config.ts` and CSS properties to
  `src/styles/global.css`. No changes were needed to the version-bump or
  translation skill templates.

  At 6.1.1, all 29 published template files, including the three Claude skill
  templates, are byte-identical to 6.0.0. No skill merge is needed.

  At 6.2.0, all three published Claude skill templates are byte-identical to
  6.1.1. Verified no-op; customized design-system/version-bump guidance and
  the unchanged translation template are preserved.

  At 7.0.0, all three published Claude skill templates are byte-identical to
  6.2.0. Verified no-op; the forks are preserved.

## TypeScript compiler configuration

The six shared-workspace importers and `fixtures/react-descriptor-host` use
TypeScript 7's `tsc` through the `@typescript/native` alias
(`npm:typescript@^7.1.2`, exact `7.1.2` in the React fixture) and the
TypeScript 6 compiler API through the `typescript` import name
(`npm:@typescript/typescript6@^6.0.2`, exact `6.0.2` in the React fixture).
`@typescript/typescript6@6.0.2` publishes `tsc6` and re-exports the
programmatic API. It depends on `@typescript/old` (`npm:typescript@^6`),
which is not the compiler that owns `node_modules/.bin/tsc`. Native `tsc`
must come from each importer's direct `@typescript/native` dependency.
Published stable versions checked on 2026-12-21: `typescript` latest
**7.1.2** (bin `tsc` only, no peer dependencies) and
`@typescript/typescript6` latest **6.0.2** (bin `tsc6` only, no peer
dependencies).

`fixtures/engine-host`, `fixtures/descriptor-host`, and the generated
default consumer stay on TypeScript `^5.9.0` and still extend the published
`@takazudo/zudo-doc/tsconfig.base.json`. The initializer package's compiler
is not the compiler installed into a project it generates.

### Pinned zudo-doc base snapshot

Current snapshot: `@takazudo/zudo-doc@19.0.0` (`create-zudo-doc@19.0.0`
gitHead `2952bda5b12c5fff50c8075ec0b17a2e702392cd`; `@takazudo/zudo-doc`
publishes no gitHead). The published `tsconfig.base.json` is byte-identical
across the 17.1.1 and 19.0.0 tarballs, so only the snapshot comments
in the root, `doc/` and React fixture tsconfigs move to 19.0.0. The JSX settings,
paths, include/exclude, checkJs/strict options and relative aliases are
unchanged. The TS7/TS6 alias arrangement and the TS 5.9 fixture line are
also unchanged. Recorded at 6.2.0: its sole change from 6.1.1
is removal of `baseUrl`. Root and doc match every upstream compiler option;
the React fixture retains its stricter `skipLibCheck: false` and `checkJs`.
Owned options, relative aliases, rebased declaration files and include/exclude
boundaries are unchanged. Root/doc checks and builds and the packed React
consumer check/build pass. Reconciliation is a verified no-op apart from
these provenance comments.

### Historical baseUrl incompatibility (6.0.0–6.1.1)

Upstream file: `@takazudo/zudo-doc@6.0.0`
`packages/zudo-doc/tsconfig.base.json`, commit
`b4f974598b27064a092eeadb5b2e5559078a8bb9`. The same blob is
`6c863a3ae09e10c187742b8f1461f061ce789adb`. A later zudo-doc package version
is not evidence that this file changed; compare the blob.

6.1.1 republishes that file. Compared on 2026-10-13 from the installed
`@takazudo/zudo-doc@6.1.1` package: `git hash-object` is still
`6c863a3ae09e10c187742b8f1461f061ce789adb`, and the file still contains
`baseUrl: "."`. Reconciliation against the owned root, doc, and
React-fixture snapshots is a no-op. Those snapshots still omit `baseUrl`.
They do not set `baseUrl: null` and they do not restore `extends`.

The base sets `baseUrl: "."`, `jsx` / `jsxImportSource` to
`@takazudo/zfb/zudo-react`, and
`files: ["./zfb-config-shim.d.ts", "./virtual-modules.d.ts"]`. TypeScript 7
rejects `baseUrl` (`TS5102`). Setting `baseUrl` to `null` is not a fix:
`tsc` can clear it while zfb's config reader keeps the inherited value, so
path aliases stop resolving in the product build.

These importers therefore own the base options instead of extending the
published file:

- repository root `tsconfig.json`
- `doc/tsconfig.json`
- `fixtures/react-descriptor-host/tsconfig.json`

Each copy omits `baseUrl`, keeps the zudo-react JSX settings, and points
`files` at that project's own
`node_modules/@takazudo/zudo-doc/zfb-config-shim.d.ts` and
`virtual-modules.d.ts`. Root and doc keep `@/*` as `./src/*`. The React
fixture keeps `checkJs` and `skipLibCheck: false`. Local include/exclude
boundaries stay in the importer. `apps/demo` and `packages/demo-ui` never
extended the base; they only drop their own `baseUrl`.
`packages/create-zudo-sg` sets `types: ["node"]` because TypeScript 7 no
longer loads `@types/*` automatically.

On the next `@takazudo/zudo-doc` bump, diff the new
`node_modules/@takazudo/zudo-doc/tsconfig.base.json` against these three
snapshots. Carry new `compilerOptions` and any new `files` entry, still
omit `baseUrl`, and rebase each new relative file from the package root
into the importer's `node_modules/@takazudo/zudo-doc/` path. Do not copy an
older Preact JSX setting back in. Re-run `pnpm check`,
`pnpm --filter @zudo-sg/doc check`, and a zfb build of each host that uses
`paths` before accepting the snapshot.
