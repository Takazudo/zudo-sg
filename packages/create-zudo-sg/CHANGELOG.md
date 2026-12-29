# Changelog

All notable changes to `create-zudo-sg` are documented in this file.

The format is based on Keep a Changelog.

## [0.5.10] - 2026-12-29

### Changed

- New default projects request `@takazudo/zudo-sg ^0.16.8` and exempt
  version `0.16.8` from the minimum release age. This engine adds opt-in
  support for scoped CSS token declarations.
- The release check now limits how long starter builds can run and reports
  their progress. It verifies fresh HTML, preview frames and assets at both
  `/` and `/reference/`, then checks that the dev server serves both injected
  routes and shuts down cleanly.

## [0.5.9] - 2026-12-26

### Changed

- Generated hosts pin ZFB 10.2.0, zudo-doc 19.3.1, zdtp 0.12.0, and
  `@takazudo/zudo-sg ^0.16.7`. The exact `minimumReleaseAgeExclude`
  entries move to the ZFB 10.2.0 family, `@takazudo/zudo-doc@19.3.1`,
  `@takazudo/zdtp@0.12.0`, and `@takazudo/zudo-sg@0.16.7`.
- There is no `feat:`, `fix:`, or breaking commit in this package since
  0.5.8. The 0.x bump is a patch; this package ships because the generated
  template changed.

## [0.5.8] - 2026-12-24

### Fixed

- `create-zudo-sg --version` prints the installed package version. It printed
  a hard-coded `0.1.0`.
- `--install` prints "Created …" and a progress line before installing, starts
  pnpm through a shell on Windows (where pnpm is a `.cmd` shim), explains a
  missing or failing pnpm and where the project was left, and no longer lists
  `pnpm install` in the next steps.
- When the project name taken from the directory is not a valid package name,
  the error suggests `--name <pkg-name>`.

### Changed

- Generated hosts depend on `@takazudo/zudo-sg ^0.16.6`, whose `zudo-sg` CLI
  gains `--help`/`--version` and clearer errors. The exact
  `minimumReleaseAgeExclude` entry moves to `@takazudo/zudo-sg@0.16.6`.

## [0.5.7] - 2026-12-23

### Changed

- Generated hosts pin ZFB 10.1.0, zudo-doc 19.2.0, zdtp 0.11.5, Vite 8.4.5,
  and `@takazudo/zudo-sg ^0.16.5`. The exact `minimumReleaseAgeExclude`
  entries move to the ZFB 10.1.0 family, `@takazudo/zudo-doc@19.2.0`,
  `@takazudo/zdtp@0.11.5`, and `@takazudo/zudo-sg@0.16.5`.
- There is no `feat:`, `fix:`, or breaking commit in this package since
  0.5.6. The 0.x bump is a patch; this package ships because the generated
  template changed.

## [0.5.6] - 2026-12-21

### Changed

- Generated hosts pin ZFB 10.0.1, zudo-doc 19.1.1, Vite 8.4.4, and
  `@takazudo/zudo-sg ^0.16.3`. zdtp stays 0.11.3. The exact
  `minimumReleaseAgeExclude` entries move to the ZFB 10.0.1 family,
  `@takazudo/zudo-doc@19.1.1`, and `@takazudo/zudo-sg@0.16.3`.
- There is no `feat:`, `fix:`, or breaking commit in this package since
  0.5.5. The 0.x bump is a patch; this package ships because the generated
  template changed.

## [0.5.5] - 2026-12-20

### Changed

- Generated hosts pin zudo-doc 19.0.1 and `@takazudo/zudo-sg ^0.16.2`.
  zudo-doc 19.0.1 no longer emits Wind's unlayered `.container` width rules
  into host CSS. ZFB stays 10.0.0 and zdtp 0.11.3. The exact
  `minimumReleaseAgeExclude` entries move to `@takazudo/zudo-doc@19.0.1` and
  `@takazudo/zudo-sg@0.16.2`.
- There is no `feat:`, `fix:`, or breaking commit in this package since
  0.5.4. The 0.x bump is a patch; this package ships because the generated
  template changed.

## [0.5.4] - 2026-12-19

### Changed

- Generated hosts pin ZFB 10.0.0, zudo-doc 19.0.0, zdtp 0.11.3, and
  `@takazudo/zudo-sg ^0.16.1`. The generated project also ships `mise.toml`
  for Node.js 26.15.0 and pnpm 12.29.0. Exact `minimumReleaseAgeExclude`
  entries move with those pins, including `@takazudo/zudo-sg@0.16.1`.
- There is no `feat:`, `fix:`, or breaking commit since 0.5.3. The 0.x bump
  is a patch. The engine release is also a patch; this package ships because
  the generated template changed.

## [0.5.3] - 2026-12-17

### Changed

- Generated hosts use `@takazudo/zudo-sg ^0.16.0`. That engine mounts the
  source code panel through `@takazudo/zudo-editor/code` and requires five
  CodeMirror peers: `@codemirror/commands ^6.10.4`,
  `@codemirror/lang-markdown ^6.5.0`, `@codemirror/language ^6.12.4`,
  `@codemirror/state ^6.7.1`, and `@codemirror/view ^6.43.8`. The generated
  host declares those five packages, so a fresh scaffold installs them. The
  exact `minimumReleaseAgeExclude` entry moves to `@takazudo/zudo-sg@0.16.0`.
- There is one `feat:` commit since 0.5.2 and no breaking commit. The 0.x
  bump is a patch. This package ships because the engine release is a minor
  and the generated template's `^0.15.2` range cannot reach 0.16.0.

## [0.5.2] - 2026-12-16

### Added

- `create-zudo-sg --template astro-react` scaffolds a host that shares Astro
  components. The default template is unchanged. The Astro template prints
  `pnpm dev` and `pnpm dev:website` as the next steps.

### Changed

- Generated hosts pin ZFB 9.1.0, zudo-doc 17.0.2, zdtp 0.11.2, and
  `@takazudo/zudo-sg ^0.15.2`. Node.js is `>=26.15.0 <27` and the package
  manager is pnpm 12.29.0. Exact `minimumReleaseAgeExclude` entries move
  with those pins, including `@takazudo/zudo-sg@0.15.2`.
- There is one `feat:` commit since 0.5.1 and no breaking commit. The 0.x
  bump is a patch. The engine release is also a patch; this package ships
  because the initializer and its generated template changed.

## [0.5.1] - 2026-12-14

### Changed

- Generated hosts pin ZFB 9.0.3, zudo-doc 17.0.1, zdtp 0.11.1, and
  `@takazudo/zudo-sg ^0.15.1`. Exact `minimumReleaseAgeExclude` entries move
  with those pins, including `@takazudo/zudo-sg@0.15.1`.
- There are no `feat:` or `fix:` commits since 0.5.0, and no breaking
  commit. The engine bump is a patch, so this release ships because the
  generated template changed.

## [0.5.0] - 2026-12-12

### Breaking Changes

- Generated hosts use `@takazudo/zudo-sg ^0.15.0`, which requires
  `@takazudo/zfb ^9.0.1`, `@takazudo/zudo-doc ^17.0.0`, and
  `@takazudo/zdtp ^0.11.0`.

### Changed

- The generated host pins ZFB 9.0.1, zudo-doc 17.0.0, zdtp 0.11.0, and
  vite 8.4.2.

## [0.4.1] - 2026-12-09

### Changed

- The generated host uses `@takazudo/zudo-sg ^0.14.1`, ZFB 8.3.0,
  zudo-doc 16.0.1, and zdtp 0.10.5.

## [0.4.0] - 2026-12-08

### Breaking Changes

- The CLI and generated hosts require Node.js 26.13.1 (`>=26.13.1 <27`).
  Version 0.3.3 accepted Node.js 24 (`>=24 <25`).

### Changed

- The generated host uses `@takazudo/zudo-sg ^0.14.0`, ZFB 8.2.0,
  zudo-doc 16.0.0, and zdtp 0.10.4.

## [0.3.3] - 2026-12-02

### Changed

- The generated host uses `@takazudo/zudo-sg ^0.13.3`, ZFB 8.1.4,
  zudo-doc 15.0.3, and zdtp 0.10.3.

## [0.3.2] - 2026-12-01

### Changed

- The generated host uses `@takazudo/zudo-sg ^0.13.2`, ZFB 8.1.2,
  zudo-doc 15.0.2, and zdtp 0.10.2.

## [0.3.1] - 2026-11-30

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 8.1.0 (was 8.0.0),
  zudo-doc 15.0.1 (was 15.0.0), and zdtp 0.10.1 (was 0.10.0).
- The starter engine range is `@takazudo/zudo-sg ^0.13.1`.

## [0.3.0] - 2026-11-29

### Breaking Changes

- New projects install zfb, zfb-runtime, and zfb-md-wasm 8.0.0 (was 7.2.0),
  zudo-doc 15.0.0 (was 14.0.0), and zdtp 0.10.0 (was 0.9.10). zfb 8 removes
  the global content helpers. Pages read `ctx.content`. The CLI requires
  Node.js 24.
- The starter engine range is `@takazudo/zudo-sg ^0.13.0`. Host chrome
  bindings use `defineChromeBindings`.

## [0.2.20] - 2026-11-24

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 7.2.0 (was 7.1.0),
  zudo-doc 14.0.0 (was 13.0.1), and zdtp 0.9.10 (was 0.9.9), the versions the
  engine is tested against. zudo-doc 14 replaces `claudeResources` and
  `codexResources` with `docSources`.
- Update the starter engine range to `@takazudo/zudo-sg ^0.12.0`, whose zfb,
  zudo-doc, and zdtp peer floors match those pins.

## [0.2.19] - 2026-11-19

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 7.1.0 (was 7.0.0),
  zudo-doc 13.0.1 (was 13.0.0), and zdtp 0.9.9 (was 0.9.8), the versions the
  engine is tested against. ZFB 7.1.0 publishes the Linux arm64 npm carrier
  again.
- Update the starter engine range to `@takazudo/zudo-sg ^0.11.0`, whose zfb,
  zudo-doc, and zdtp peer floors match those pins.

## [0.2.18] - 2026-11-16

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 7.0.0 (was 6.0.1),
  zudo-doc 13.0.0 (was 10.0.3), and zdtp 0.9.8 (was 0.9.5), the versions the
  engine is tested against. ZFB 7 does not publish the Linux arm64 npm carrier.
- Update the starter engine range to `@takazudo/zudo-sg ^0.10.0`, whose zfb,
  zudo-doc, and zdtp peer floors match those pins.

## [0.2.17] - 2026-11-12

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.9.5`.
- Published through the hardened release coordinator: the publish job now
  succeeds once `pnpm publish` succeeds, and registry visibility is awaited
  during GitHub Release finalization.

## [0.2.16] - 2026-11-12

### Changed

- New projects install zdtp 0.9.5 (was 0.9.4), the version the engine is
  tested against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.9.4`, whose zdtp
  peer floor matches that pin.

## [0.2.15] - 2026-11-12

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.9.3`.
- Publish through npm Trusted Publishing (GitHub OIDC) with provenance; no
  long-lived npm token is used.

## [0.2.14] - 2026-11-12

### Changed

- New projects install zudo-doc 10.0.3 (was 10.0.1) and zdtp 0.9.4 (was 0.9.3),
  the versions the engine is tested against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.9.2`, whose
  zudo-doc and zdtp peer floors match those pins.

## [0.2.13] - 2026-11-11

### Changed

- New projects install zudo-doc 10.0.1 (was 10.0.0), Vite 8.3.7, Vitest 5.1.0,
  happy-dom 21.0.4, and katex ^0.19.1, the versions the engine is tested
  against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.9.1`, whose
  zudo-doc peer floor matches that pin.

## [0.2.12] - 2026-11-11

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 6.0.1 (was 5.2.2),
  zudo-doc 10.0.0 (was 9.1.4), and zdtp 0.9.3 (was 0.9.0), the versions the
  engine is tested against. zudo-doc 10 aliases `themePack: "default"` to
  Graphite; Classic is `themePack: "classic"`.
- Update the starter engine range to `@takazudo/zudo-sg ^0.9.0`, whose zfb,
  zudo-doc, and zdtp peer floors match those pins.

## [0.2.11] - 2026-11-07

### Changed

- New projects install zudo-doc 9.1.4 (was 9.1.3), the version the engine is
  tested against. 9.1.4 has no package-specific changes.
- Update the starter engine range to `@takazudo/zudo-sg ^0.8.3`, whose zudo-doc
  peer floor matches that pin.

## [0.2.10] - 2026-11-06

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 5.2.2 (was 5.1.5)
  and zudo-doc 9.1.3 (was 9.1.1), the versions the engine is tested
  against. zfb 5.2.2 includes the client-router fixes for form submission
  and SVG/xlink URL resolution.
- Update the starter engine range to `@takazudo/zudo-sg ^0.8.2`, whose zfb
  and zudo-doc peer floors match those pins.

## [0.2.9] - 2026-10-30

### Changed

- New projects install zudo-doc 9.1.1 (was 9.1.0), which fixes the 9.1.0
  `categoryMatch` regression for dash satellite directories.
- Update the starter engine range to `@takazudo/zudo-sg ^0.8.1`, whose
  zudo-doc peer floor matches that pin.

## [0.2.8] - 2026-10-28

### Changed

- New projects install zdtp 0.9.0 (was 0.8.7), which renders with zfb's
  zudo-react runtime instead of Preact, and zudo-doc 9.1.0 (was 9.0.0), the
  versions the engine is tested against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.8.0`, whose zdtp
  and zudo-doc peer floors match those pins. New projects no longer install
  Preact.

## [0.2.7] - 2026-10-27

### Changed

- New projects install zudo-doc 9.0.0 (was 8.1.0), zfb, zfb-runtime, and
  zfb-md-wasm 5.1.5 (was 5.1.2), and zdtp 0.8.7 (was 0.8.6), the versions the
  engine is tested against. zudo-doc 9 makes Graphite the default theme pack,
  so new projects use it unless `themePack` is set.
- Update the starter engine range to `@takazudo/zudo-sg ^0.7.0`, whose
  zudo-doc, zfb, and zdtp peer floors match those pins.

## [0.2.6] - 2026-10-25

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 5.1.2 (was 4.5.3) and
  zudo-doc 8.1.0 (was 7.0.0), the versions the engine is tested against.
  Generated projects still declare Node `>=24 <25`. The `create-zudo-sg`
  command itself still runs on Node 22.
- Update the starter engine range to `@takazudo/zudo-sg ^0.6.0`, whose zfb and
  zudo-doc peer floors match those pins.

## [0.2.5] - 2026-10-19

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 4.5.3 (was 4.5.2),
  zudo-doc 7.0.0 (was 6.2.0), and KaTeX 0.19.0 (was 0.16.x), the versions the
  engine is tested against.
- Generated projects now declare Node `>=24 <25`, which zudo-doc 7 requires.
  The `create-zudo-sg` command itself still runs on Node 22.
- Update the starter engine range to `@takazudo/zudo-sg ^0.5.6`, whose
  zudo-doc peer accepts both 6.2.0 and 7.

## [0.2.4] - 2026-10-16

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 4.5.2 (was 4.4.0)
  and zudo-doc 6.2.0 (was 6.1.1), the versions the engine is tested against.
- The scaffold's release-age exclusions now also cover zfb's own
  `@takazudo/*` dependencies (such as zfb-slugify), so a fresh install does not
  stall on them.
- Update the starter engine range to `@takazudo/zudo-sg ^0.5.5`, whose zfb and
  zudo-doc peer floors match those pins.

## [0.2.3] - 2026-10-13

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 4.4.0 (was 4.3.3),
  the version the engine is tested against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.5.4`, whose zfb peer
  floor matches that pin.

## [0.2.2] - 2026-10-13

### Changed

- New projects install zfb, zfb-runtime, and zfb-md-wasm 4.3.3 (was 4.3.1)
  and zudo-doc 6.1.1 (was 6.0.0), the versions the engine is tested against.
- Update the starter engine range to `@takazudo/zudo-sg ^0.5.3`, whose zfb and
  zudo-doc peer floors match those pins and which accepts a catalog root
  beneath a symlinked ancestor directory.

## [0.2.1] - 2026-10-12

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.5.2`, which raises
  the engine's CodeMirror and Lezer dependency minimums.
- Development tooling only: type checks run on the native TypeScript 7
  compiler through the TypeScript 6 API, and the publish workflow uses
  `actions/setup-node` v7.1.0.

## [0.2.0] - 2026-10-12

This release moves the generated starter to the zfb 4 and zudo-doc 6 stack and
the newly published `@takazudo/zudo-sg` 0.5 line.

### Breaking Changes

- New projects use zudo-react and zudo-wind instead of the old Preact host and
  Tailwind setup. The template pins zfb, zfb-runtime, and zfb-md-wasm to 4.3.1,
  zudo-doc to 6.0.0, and zdtp to 0.8.6. Existing generated projects should
  follow the migration guides rather than replacing files in place.
- The starter now installs `@takazudo/zudo-sg ^0.5.0`; its new framework and
  peer contracts do not resolve through the prior `^0.4.1` range.

### Changed

- Generate zudo-react stories, component scaffolds, route wrappers, and token
  panel bootstrap wiring that hydrate under zfb 4.
- Configure wind tokens and the engine's `wind.json` manifest, and generate
  the UI token manifest for the migrated CSS pipeline.

### Fixed

- Defer the engine-route preview panel bootstrap decision until client
  activation, so the generated starter hydrates and replays early clicks.

## [0.1.10] - 2026-09-27

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.4.1`, which brings
  the WCAG AA, scheme-following code-panel editor theme.
- Update the starter's `@takazudo/zudo-doc` pin to 5.28.0, including its exact
  release-age exclusion.

## [0.1.9] - 2026-09-27

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.4.0`.
- Update the starter's `@takazudo/zdtp` pin to 0.8.5, the version the new
  engine requires, which keeps the preview token panel working across SPA
  navigation and reloads.
- Update the starter's zfb, zfb-runtime, and zfb-md-wasm pins to 2.21.1,
  including the exact release-age exclusions for their native packages.

## [0.1.8] - 2026-09-25

### Changed

- Update the starter's zfb, zfb-runtime, and zfb-md-wasm pins to 2.20.3,
  including the exact release-age exclusions for their native packages.
- Update the starter engine range to `@takazudo/zudo-sg ^0.3.6`.

### Fixed

- Make template regeneration work through symlinked paths, including macOS
  temporary directories, while preserving import-only use from stdin.

## [0.1.7] - 2026-09-25

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.3.5`.
- Add Preview, Preview 2, and Canvas example stories to demonstrate distinct
  detail and preview routes in the generated styleguide.
- Enable SPA page transitions in the starter and mount the preview panel
  bootstrap on engine routes while retaining early-click capture on host pages.

### Fixed

- Keep the public preview-token header trigger responsive to clicks before
  its load island is ready, including navigation from a host page.

## [0.1.6] - 2026-09-24

### Changed

- Update the starter's zfb, zudo-doc, and zdtp versions, and its engine range
  to `@takazudo/zudo-sg ^0.3.4`.
- Update the GitHub Actions dependencies used by the initializer publish
  workflow.

### Fixed

- Ignore `.zudo-doc/` build output in newly scaffolded projects.

## [0.1.5] - 2026-09-23

### Changed

- Support optional host token-group metadata in the starter preview panel,
  while retaining type compatibility with legacy five-array manifests.
- Update the starter engine range to `@takazudo/zudo-sg ^0.3.2`, which supports
  host-defined token vocabularies, portable component scaffolds, and unique
  registry import bindings.
- Verify flat and nested generated components in the packed starter proof,
  including typechecking and built routes.

## [0.1.4] - 2026-09-21

Gives a fresh starter a working preview token panel, not just the button that
opens one.

### Added

- Scaffold the wiring the preview token panel needs: a `_body-end-islands.tsx`
  that mounts `PreviewTokenPanelBootstrap` on the injected `/components/*` and
  `/tokens` routes, a `_chrome-bindings.tsx`, a generated
  `src/styleguide/token-manifest.ts`, and a `src/config/preview-token-panel-tabs.ts`
  the panel reads its tabs from.
- Turn on `bundleZdtp` and a tabs-only `zdtpApplyProxy` in the starter's
  `zfb.config.ts`, so the panel gets the real zdtp loader instead of the
  throwing stub without opting into the dev-only Apply endpoint.

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.3.1`, whose header
  token trigger opens the panel the scaffold now wires.
- Document the new scaffold contents and the `routingFile` + `writeRoot` opt-in
  for the panel's Apply step in the README.

## [0.1.3] - 2026-09-21

Stops fresh starters from requesting favicons they never shipped, and moves
them onto the engine's new chrome token namespace.

### Fixed

- Set the starter's favicon to the self-contained inline icon instead of
  advertising four `/favicon*` files the template does not create, which made a
  clean build log four missing-asset errors on first load.
- Verify after every packed build that each local head asset a generated page
  links to actually exists, so a reintroduced missing icon or stylesheet fails
  the release gate rather than the adopter's browser console.

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.3.0`, which reads its
  chrome colors from the `--sg-*` namespace. The starter's own stylesheet now
  sets those roles explicitly, so the catalog chrome renders correctly whatever
  order a project imports its component theme in.

## [0.1.2] - 2026-09-20

Gives fresh starter projects a styled homepage and usable default navigation.

### Fixed

- Style the host-owned homepage with token-based typography, spacing, and
  clearly visible links to Components and Design Tokens after Tailwind preflight.
- Verify the packed starter's homepage markup and generated utility CSS.

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.2.2`, which supplies
  default header navigation and search controls for minimally configured hosts.

## [0.1.1] - 2026-09-20

Hardens fresh starter projects and aligns them with `@takazudo/zudo-sg 0.2.1`.

### Fixed

- Include the complete host stylesheet needed by the catalog, detail
  workbench, token dashboard, and responsive sidebar.
- Ignore generated zfb cache and temporary build artifacts while continuing to
  track the generated lockfile.
- Exempt the starter's exact shipped zfb, zudo-doc, zdtp, and zudo-sg versions
  from pnpm's minimum-release-age policy, including zfb platform binaries.
- Let the first `gen-registry` run create its output instead of requiring a
  marker-only seed file.

### Changed

- Update the starter engine range to `@takazudo/zudo-sg ^0.2.1`.
- Verify generated lockfiles with a clean frozen install before release.

## [0.1.0] - 2026-09-20

Initial release of the pnpm-only `create-zudo-sg` initializer.

### Added

- Scaffold a private Preact + zfb host from the bundled starter template.
- Support project-directory prompts, npm package-name validation, `--name`,
  `--install` / `--no-install`, `--yes`, `--help`, and `--version`.
- Include the working `@takazudo/zudo-sg` host configuration, example stories,
  token CSS, generated-registry seed, and preview stylesheet entry.
