import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import config from "../../../zfb.config";
import { settings } from "../settings";

describe("root zfb integration contract", () => {
  it("keeps the advanced preset collections and appends component docs once", () => {
    expect(config.collections?.map(({ name }) => name)).toEqual([
      "docs",
      "componentDocs",
    ]);
    expect(config.resolveMarkdownLinks?.dirs.map(({ dir }) => dir)).toEqual([
      "src/content/docs",
    ]);
  });

  it("keeps metadata serialization after preset history and appends the zudo-sg engine plugins last", () => {
    expect(config.plugins?.map(({ name }) => name)).toEqual([
      "@takazudo/zudo-doc/plugins/routes",
      // zudo-doc 14 always registers doc-sources. This host leaves docSources
      // unset, so the plugin's default is an empty list.
      "@takazudo/zudo-doc/plugins/doc-sources",
      "@takazudo/zudo-doc/plugins/doc-history",
      "@takazudo/zudo-doc/plugins/search-index",
      "@takazudo/zudo-doc/plugins/theme-packs",
      "@takazudo/zudo-doc/plugins/llms-txt",
      "@takazudo/zudo-doc/plugins/img-src-check",
      // zudo-doc 17 bundles disabled optional-peer gates by default and adds a
      // loader plugin only for an enabled feature. math is off, so there is no
      // katex-loader. bundleZdtp swaps in the real zdtp loader even though
      // designTokenPanel is off (the preview panel needs it), and docHistory
      // swaps in the real diff loader for Compare.
      "@takazudo/zudo-doc/plugins/zdtp-loader",
      "@takazudo/zudo-doc/plugins/diff-loader",
      "./pages/lib/_doc-history-meta.mjs",
      "@takazudo/zudo-sg/plugins/routes",
      "@takazudo/zudo-sg/plugins/preview-css",
      "@takazudo/zudo-sg/plugins/zdtp-apply-proxy",
    ]);
  });

  it("enables the strict bridge and relies on zfb native public copying", () => {
    expect(config.strictContentBridge).toBe(true);
    expect(config.base).toBe("/");
    expect(config.publicDir).toBeUndefined();
    expect(config.copyPublicWithBase).toBeUndefined();
    expect(config.plugins?.some(({ name }) => name.includes("copy-public"))).toBe(
      false,
    );
  });

  it("keeps the root bundle boundary and image dimensions enabled", () => {
    expect(config.bundle).toEqual({
      exclude: ["apps/demo/**", "doc/**", "fixtures/astro-react/**", "packages/create-zudo-sg/dist/astro-react/**"],
      mainFields: ["main", "module"],
      external: ["msw", "msw/browser"],
    });
    expect(config.markdown?.features?.imageDimensions).toEqual({});
  });

  it("passes the complete host settings through the route descriptor, header token trigger included", () => {
    const routes = config.plugins?.find(
      ({ name }) => name === "@takazudo/zudo-doc/plugins/routes",
    );
    const routeSettings = routes?.options?.settings as
      | { headerRightItems?: unknown[] }
      | undefined;

    // The trigger (#813/#816) is listed in src/config/settings.ts itself, so
    // `pages/index.tsx`'s own header carries it too — see the comment there.
    // withZudoSg() therefore finds it already installed and appends nothing.
    // zudo-doc 10 resolves the authored `themePack: "default"` alias to
    // Graphite before the route descriptor is sealed.
    expect(settings.themePack).toBe("default");
    expect(routeSettings).toEqual({
      ...settings,
      bundleZdtp: true,
      themePack: "graphite",
    });

    const triggers = (settings.headerRightItems as Array<{ type: string; html?: string }>).filter(
      (item) => item.type === "html" && item.html?.includes("sg-preview-tokens-trigger"),
    );
    expect(triggers).toHaveLength(1);

    expect(settings).toMatchObject({
      // The doc-chrome token panel is gone; only the engine's preview panel
      // and the /tokens dashboard remain, so the preset must NOT mount
      // zudo-doc's own panel — while `bundleZdtp` above keeps the real
      // zdtp loader in the build for the preview panel.
      designTokenPanel: false,
      logo: "/img/logo.svg",
      headerBrand: { icon: "/img/brand/zudo-sg-symbol-small.svg" },
      favicon: {
        svg: "/favicon.svg",
        png32: "/favicon-32x32.png",
        png16: "/favicon-16x16.png",
        ico: "/favicon.ico",
      },
      siteUrl: "https://zudo-sg.zudolab.dev",
      metaTags: {
        ogImage: "/img/social-card.png",
        twitterCard: "summary_large_image",
      },
      entryDocSlug: "overview",
      tocToggle: true,
      versions: [],
    });
  });

  it("preserves wind policies, package manifests, engine roles and complete search candidates", () => {
    expect(config.wind).toMatchObject({
      strict: true,
      dark: false,
      reset: "owned-v1",
      utilities: { placement: "before-authored" },
      breakpoints: {
        sm: { minWidthPx: 640 }, md: { minWidthPx: 768 },
        lg: { minWidthPx: 1024 }, xl: { minWidthPx: 1280 },
      },
      sources: { roots: ["pages", "src", "packages/demo-ui/src"], classHelpers: ["cx", "cn"] },
      tokens: { colors: { "sg-fg": "var(--sg-fg)", fg: "var(--color-fg)" } },
    });
    // zudo-doc owns its manifest through its preset, the engine augments wind.
    expect(config.presets).toHaveLength(1);
    expect(Object.keys(config.wind?.manifests ?? {})).toEqual(["zudo-sg"]);
    const script = readFileSync("pages/lib/_search-widget-script.ts", "utf8");
    const candidates = [...script.matchAll(/\.className\s*=\s*"([^"]+)"/g)]
      .flatMap((match) => match[1]!.split(/\s+/));
    expect(candidates.length).toBeGreaterThan(0);
    expect(new Set(config.wind?.safelist?.["search-widget"])).toEqual(new Set(candidates));
  });

  it("keeps the zudo-doc 6 task-list and footnote defaults", () => {
    expect(config.markdown?.gfm).toEqual({
      taskListItem: true,
      footnoteDefinition: true,
    });
  });
});
