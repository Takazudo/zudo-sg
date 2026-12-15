# @takazudo/zudo-sg-vite

Connect a zfb styleguide to a React preview built with Vite 8. Keep this package, Vite, React, ReactDOM and `@takazudo/zudo-sg-react` in the catalog workspace. The production website imports only its UI. The two adapter packages need a release before registry installation. Until then, use local tarballs as in the [Astro fixture](../../fixtures/astro-react).

## Connect the preview

Run from the zfb application, for example `apps/styleguide`. In `zudo-sg.config.mjs`, set these options alongside the existing preview styles and token settings.

```js
export default {
  registry: { mode: "descriptor", module: "./src/story-descriptors.ts" },
  externalPreview: { url: "/frame/", runtime: "external-v1" },
};
```

Create `catalog.mjs` in the same directory.

```js
import { buildCatalog, devCatalog, generateCatalog } from "@takazudo/zudo-sg-vite";

const options = {
  root: "../..",
  stories: "packages/ui/src/**/*.stories.tsx",
  styles: ["packages/ui/src/tokens.css"],
  alias: { "@ui": "packages/ui/src" },
  base: process.env.ZUDO_SG_BASE ?? "/",
  port: Number(process.env.ZUDO_SG_PORT ?? 0),
};
const commands = { generate: generateCatalog, dev: devCatalog, build: buildCatalog };
await commands[process.argv[2]](options);
```

Run `node catalog.mjs generate` before type checking. Import `{ base }` from `"./.zudo-sg/base"` in `zfb.config.ts` and pass it to `zudoDoc({ base, ... })`. Ignore `.zudo-sg/` and `src/story-descriptors.ts` in Git. Move existing authored descriptors before generating. Regenerate the token manifest separately when required by the catalog.

- `node catalog.mjs dev` starts zfb on a private loopback port. Open the **Catalog** URL printed after the server is ready. The public development port proxies catalog requests to zfb and serves Vite under the same origin. Port zero selects a free port. An occupied explicit port fails startup. Stop with Ctrl+C.
- `ZUDO_SG_BASE=/styleguide/ node catalog.mjs build` builds the zfb routes and Vite preview. Mount the complete `dist/` directory at `/styleguide/`, including `dist/frame/`. For root hosting omit the environment variable.
- `root` and optional `catalogRoot` resolve from the working directory. The stories glob, alias targets and ordered global styles resolve from `root`. Import local assets, fonts and CSS Modules from the UI as usual. Vite runs without loading the website's Vite config. Supply project-owned wrappers for framework APIs.

## Author and troubleshoot stories

Use a direct default `defineStory({ title, component, ... })` call and named `export const` variants in each `.stories.tsx` file. See the [React adapter](../react). Discovery reads inline JSON literals from TypeScript syntax and keeps render functions and providers in the frame. The Code panel shows the story source. Use explicit unique slugs if final title segments collide.

Vite handles TSX and CSS edits. Adding, renaming or removing stories regenerates loaders and descriptors. Allow zfb to finish regenerating its routes before opening the new URL. Fix discovery errors at the indicated file and line, then save. If an iframe is blank, check the Catalog URL, matching base, browser console and that both apps resolve a compatible React version.

## Capture thumbnails

The default tile is a labelled placeholder. For PNGs, pass `capture: { width, height, page }` to `buildCatalog`. The caller owns the browser and supplies an `ExternalCapturePage` from `@takazudo/zudo-sg/registry/external-catalog-node`. Forward viewport, navigation and screenshot calls to the browser page. In its document, wait for `window.zudoSgPreview.getSnapshot().ready` and return `window.zudoSgPreview.whenStable()`. Forward the snapshot method to that same runtime. The build returns validated receipts and writes images under `dist/frame/captures/`. Keep receipts with the build evidence. A failed capture fails the build.
