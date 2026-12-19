# create-zudo-sg

`create-zudo-sg` is the pnpm-only initializer for a new
[`@takazudo/zudo-sg`](https://github.com/Takazudo/zudo-sg/tree/main/packages/styleguide)
styleguide host. It copies a small, working zudo-react + zfb project into a new
directory; the generated project is private and is ready to customize.

## Quick start

```sh
pnpm create zudo-sg@latest my-styleguide
cd my-styleguide
pnpm install
pnpm gen-registry
pnpm gen-token-manifest
pnpm test
pnpm dev
```

The command defaults to no dependency installation and prints the setup
commands after it creates the project. Pass `--install` when the initializer
should run `pnpm install` for you. The generated `package.json` pins the
package manager to pnpm, and this release has no npm, yarn, or `--pm` mode.
Commit the generated `pnpm-lock.yaml` so the host's dependency resolution is
reproducible.

## Usage

```txt
create-zudo-sg [project-dir] [options]
```

| Option | Description |
| --- | --- |
| `[project-dir]` | Directory to create. If omitted, the CLI prompts when it has a TTY. |
| `--name <pkg-name>` | Package name written to the generated `package.json`; defaults to the directory basename. |
| `--template <name>` | Choose `default` (zudo-react) or `astro-react` (shared React UI). |
| `--install` | Run `pnpm install` after copying the template. |
| `--no-install` | Do not install dependencies (the default). |
| `--yes` | Do not prompt. A project directory is required with this flag. |
| `--help` | Print usage and options. |
| `--version` | Print the initializer version. |

The target directory must be empty or not exist. The package name must follow
npm's lowercase package-name rules; scoped names are accepted with
`--name @scope/project`. The initializer does not add feature prompts or
overwrite an existing project.

## Astro and React workspace

After the initializer and both adapters are released, use
`pnpm create zudo-sg@latest example --template astro-react`. Until then,
verify with packed local versions of the initializer, engine,
`@takazudo/zudo-sg-react` and `@takazudo/zudo-sg-vite`.

Run `pnpm install` and `pnpm check` in the generated directory. Use `pnpm dev`
for the catalog and its preview and `pnpm dev:website` in a second terminal
for Astro. Both consume the same TSX files under `packages/ui/src`. Use
`pnpm build` for both static sites. The generated README covers subdirectory
deployment and adding the catalog to an existing workspace.

The package build stages this template from `fixtures/astro-react` into
`dist/astro-react`. Keep fixture paths in `scripts/build-astro-template.mjs`
synchronized when adding new file types.

## What the default scaffold contains

The template is a minimal host, not a copy of this repository's full site. It
contains:

- `zfb.config.ts` composing `zudoDoc()` and `withZudoSg()` with a root base,
  `bundleZdtp: true`, and `chromeBindingsModule: "./pages/lib/_chrome-bindings.tsx"`.
- `zfb.config.ts` uses an inline `favicon: "auto"`; replace it with a path or `FaviconConfig` when adding real icons under `public/`.
- `zudo-sg.config.mjs` with a local `ui/` components root, registry output,
  preview stylesheet, category order, token-manifest inputs, and a tabs-only
  `zdtpApplyProxy: { tabsModule }` (see "The preview token panel, out of the
  box" below).
- `pages/index.tsx`, `pages/lib/_body-end-islands.tsx`, and
  `pages/lib/_chrome-bindings.tsx`, plus an optional
  `pages/lib/_zudo-sg-islands.ts` import shim, for the host page and for
  mounting the preview token panel on the injected `/components/*` and
  `/tokens` routes.
- Three small zudo-react examples under `ui/`: Button, Card, and Counter, with
  co-located stories and a Button MDX document.
- `src/styleguide/sg-registry.ts`, generated from the three example stories.
  Run `pnpm gen-registry` after changing stories; the CLI also bootstraps a
  missing or whitespace-only output.
- `src/content/docs/getting-started.mdx`, a seed page for the generated host's
  documentation route.
- `src/styles/global.css`, the automatically discovered host stylesheet, plus
  `src/styles/preview-entry.css` for standalone previews and
  `src/styles/ui-tokens.css`, the token source used by `pnpm gen-token-manifest`.
- `tsconfig.json`, `mise.toml` (Node.js 26.15.0 and pnpm 12.29.0), and
  `pnpm-workspace.yaml`, a workspace policy suitable for a fresh host.

The initializer replaces the package-name placeholder in the template and
renames the package-safe `_gitignore` to `.gitignore`. The token manifest is
generated after installation; it is intentionally not checked into the
template seed.

## The preview token panel, out of the box

`withZudoSg()` injects a header button (the tokens icon, hidden outside the
catalog routes) that opens the engine's preview token panel — the same panel
a component detail page's workbench toolbar and the `/tokens` dashboards
open. This is on by default (`headerTokenTrigger: true`); the scaffold does
not need to wire it.

What the scaffold does still wire, so the button opens a *working* panel
instead of an inert one:

- `zudo-sg.config.mjs`'s `zdtpApplyProxy: { tabsModule: "./src/config/preview-token-panel-tabs.ts" }`
  gives the panel its manifest-derived tabs. Without a `tabsModule` the panel
  has nothing to render.
- `pages/lib/_chrome-bindings.tsx`, wired via `chromeBindingsModule`, mounts
  `pages/lib/_body-end-islands.tsx` (which bootstraps the panel) on the
  injected `/components/*` and `/tokens` routes too, not just the host-owned
  `/`.

The public header trigger installs an early toggle capture before the load
island is ready. A host with its own header trigger can render
`previewTokenPanelCaptureScript()` from `@takazudo/zudo-sg/token-tweak` in a
body-end `<script>` before `PreviewTokenPanelBootstrap` on both host and engine
routes. The helper is safe to render on each route; the bootstrap drains the
captured click parity once its listener is ready. The scaffold's
`BodyEndIslands` shows this composition.

This ships **tabs without the Apply write sandbox** — `zdtpApplyProxy` also
accepts `routingFile` and `writeRoot`, together, as an opt-in next step: they
let the panel's **Apply** button persist a tweak directly into your project's
CSS source under a running `pnpm dev`, instead of round-tripping through
`localStorage`/JSON export only. `routingFile` and `writeRoot` are optional
together (a tabs-only config, as shipped, omits both); supplying one without
the other is invalid. A fresh scaffold has no sensible default `writeRoot`,
which is why this step is left for you to add once your CSS source layout is
settled — see the root project's
[Design Token Panel guide](https://github.com/Takazudo/zudo-sg/blob/main/src/content/docs/overview/token-panels.mdx)
for the wiring shape.

## Styles

zfb discovers `src/styles/global.css` automatically; no page import or config
entry is needed. Keep its imports in this order:

1. Declare `@layer zw-reset, zd-flow`; zfb's wind compiler supplies its owned
   reset and utility rules.
2. Import `@takazudo/zudo-doc/theme.css`, then `./ui-tokens.css` and your local
   `./components.css`. Define host tokens as ordinary `:root` properties and
   map them in `zfb.config.ts` under `wind.tokens`.
3. Import zudo-doc's `content.css`, `features.css`, and `page-loading.css`, in
   that order.
4. Import `@takazudo/zdtp/dashboard/styles.css` after content styles so the
   `/tokens` dashboard wins ties with prose rules, then import
   `@takazudo/zudo-sg/styles.css`.

Wind utilities and engine styles are unlayered. Configure
`wind.sources.roots` in `zfb.config.ts` for host source directories;
`withZudoSg()` registers the engine's public `wind.json` manifest. Do not add
a separate utility stylesheet or another reset.

### Three token worlds and engine overrides

The generated host has three color-token worlds: zudo-doc's `--zd-*` roles for
the documentation shell, zudo-sg's raw `--sg-*` roles for catalog chrome, and
the host component library's `:root` tokens (usually `--color-*`) for previewed
components. Keep the engine and component-library roles separate.

The engine defaults are plain `--sg-*` properties under `:where(:root)`, separate from
the host's `--color-*` properties. zudo-doc 6's `theme.css` supplies its own token
values without resetting host colors. Retheme engine chrome with an ordinary,
unlayered override in any import position:

```css
:root {
  --sg-border: oklch(0.72 0.02 65);
}
```

If the host previously used bare `--color-border` to style engine chrome, migrate that
declaration to `--sg-border` (and migrate each other chrome role to its corresponding
`--sg-*` role). `--color-border` can still style the host's own components. Import
`theme.css` before the host's token styles, then declare intentional `:root`
overrides afterward. The engine's raw `--sg-*` namespace remains separate.

The preview document uses `src/styles/preview-entry.css` independently. Keep
its input local to the host:

```css
@layer zw-reset;
@import "./ui-tokens.css";
@import "./components.css";
```

The preview compiler scans the configured component roots and scopes token
roots under `:root[data-sg-preview-doc]`. Keep dashboard and catalog chrome
imports in the host's global entry.

## Release-age exemptions

The generated `pnpm-workspace.yaml` exempts only the exact versions shipped by
this starter: zfb, its runtime and wasm packages, zudo-doc, zdtp, the engine,
and zfb's platform binaries. Later dependency upgrades are not covered by
these entries and follow the consumer's normal `minimumReleaseAge` policy.
The platform binaries have their own entries because the package resolver
checks each optional package independently.

## Host requirements and caveats

The starter targets zudo-react + zfb hosts on zudo-doc 15, so the generated
project requires Node.js 26.15.0 (`"engines": { "node": ">=26.15.0 <27" }`) and installs
KaTeX 0.19. The generated `mise.toml` pins Node.js 26.15.0 and pnpm 12.29.0.
The `create-zudo-sg` CLI itself also requires Node.js 26.15.0.

Keep these dependencies in a host that adopts the engine:

- `@takazudo/zdtp` is required by the injected `/tokens` route at build time,
  and by the header trigger's preview token panel at runtime — `bundleZdtp: true`
  in the generated `zfb.config.ts` keeps that panel on the real zdtp loader
  instead of zudo-doc's throwing stub (zudolab/zudo-doc#4261). Do not drop it.
- `diff` and `katex` are required by the published zudo-doc route dist that
  the host loads, even when the corresponding optional features are disabled.
- The engine's zdtp dashboard adapter mounts through the host's zudo-react
  runtime (zdtp 0.9.0 is Preact-free). Host components and stories use
  zudo-react and do not add a `preact` dependency.

Keep the `tokens` block in `zudo-sg.config.mjs` as well. The initializer's
configuration is typed with `tokens` required, and `gen-token-manifest` needs
its two CSS paths and `manifestOut`; removing it makes the printed setup step
fail and leaves the token dashboards without their manifest.

For a host that already exists, use the manual composition and dependency
steps in the [`@takazudo/zudo-sg` installation guide](https://github.com/Takazudo/zudo-sg/tree/main/packages/styleguide#installation)
instead of copying this template by hand.

## License

MIT
