// zudo-doc chrome reconstruction for the engine routes (ADR
// docs/adr/styleguide-engine.md decision 10). Model: zudo-doc 15's
// `createChromeLoader`. Sole importer of `virtual:zudo-doc-route-context` and
// `virtual:zudo-doc-chrome-bindings` (both registered by
// `@takazudo/zudo-doc/plugins/routes`, which the engine routes plugin requires).
//
// The host's `chromeBindings` are spread verbatim, so its BodyEndIslands
// override (doc-chrome token panel, preview token panel, enlarge islands)
// mounts on the engine routes exactly as on the zudo-doc doc routes.
// Docs are read from the request's content view; there is no module-level
// route context.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { ContentView } from "@takazudo/zfb/content";
import { routeContext } from "virtual:zudo-doc-route-context";
import { chromeBindings } from "virtual:zudo-doc-chrome-bindings";
import type { RouteContextPayload } from "@takazudo/zudo-doc/route-context";
import { createChromeLoader } from "@takazudo/zudo-doc/chrome";
import { resolveThemePackSsrSlug } from "@takazudo/zudo-doc/theme";
import type { StyleguideLayoutProps } from "../chrome/index.js";
import { buildNavNodes } from "../registry/index.js";
import { ctx, withBase } from "./_context.js";
import { registry } from "./_registry.js";
import { collections } from "./_collections.js";
import { collectionPath } from "../collections/index.js";

const payload = routeContext as unknown as RouteContextPayload;

/** Route context + chrome for one content revision. */
export const loadPage = createChromeLoader(payload, chromeBindings);

/** Serializable site settings from the routes-plugin payload. */
export const settings = payload.settings;

/** Host color schemes from the same payload (`null` when the feature is off). */
export const colorSchemes = payload.colorSchemes ?? null;

/** The styleguide sidebar tree, built once and shared by every engine route. */
export const navNodes = buildNavNodes(registry, {
  withBase,
  routes: ctx.routes,
  collections: (ctx.disabledRoutes ?? []).includes("collection")
    ? []
    : collections.map((c) => ({ slug: c.slug, title: c.title, href: withBase(collectionPath(ctx.routes.collection, c.slug)) })),
});

export interface ChromeSlotOptions {
  /** Raw page title — HeadWithDefaults composes "<title> | <siteName>". */
  pageTitle: string;
  /** Root-absolute route path before the base prefix. */
  path: string;
  /** Extra `<head>` content appended after HeadWithDefaults. */
  extraHead?: JSX.Element;
  /** Active styleguide slug; with `hideSidebar` unset it also scopes the mobile drawer. */
  activeSlug?: string;
  /** Standalone page (e.g. /tokens): the mobile drawer keeps the root menu. */
  hideSidebar?: boolean;
}

type ChromeProps = Pick<
  StyleguideLayoutProps,
  "title" | "lang" | "head" | "header" | "footer" | "bodyEnd" | "navNodes" | "sidebarToggle" | "enableClientRouter" | "noindex" | "dataThemePack"
>;

/** Every StyleguideLayout prop that comes from the doc chrome and the site settings. */
export async function chromeProps(content: ContentView, { pageTitle, path, extraHead, activeSlug, hideSidebar = false }: ChromeSlotOptions): Promise<ChromeProps> {
  const { routeCtx, chrome } = await loadPage(content);
  const locale = routeCtx.defaultLocale;
  const themePackSsrSlug = resolveThemePackSsrSlug(
    routeCtx.themePackRegistry ?? null,
    routeCtx.settings,
  );
  const { HeadWithDefaults, HeaderWithDefaults, FooterWithDefaults, BodyEndIslands, composeMetaTitle } = chrome;
  const head = <HeadWithDefaults title={pageTitle} />;
  // `sidebarNodes` (zudo-doc >= 5.25.0, zudolab/zudo-doc#4212) hands the
  // registry-built tree straight to the mobile drawer, so the engine routes get
  // the component tree without the host having to bind a replacement `Header`.
  // The array form is passed to `SidebarToggle` verbatim — no default build, no
  // version-href remapping — which is what these non-docs routes need.
  const headerProps: Parameters<typeof HeaderWithDefaults>[0] = {
    lang: locale,
    currentPath: withBase(path),
    ...(hideSidebar ? {} : { sidebarNodes: navNodes, currentSlug: activeSlug }),
  };
  return {
    title: composeMetaTitle(pageTitle),
    lang: locale,
    head: extraHead ? (
      <>
        {head}
        {extraHead}
      </>
    ) : (
      head
    ),
    header: <HeaderWithDefaults {...headerProps} />,
    footer: <FooterWithDefaults lang={locale} />,
    // Marker for the header trigger's visibility script (sibling issue #814):
    // `document.querySelector("[data-sg-engine-route]")` after every
    // navigation. It sits in bodyEnd, not the header, because the header
    // carries `data-zfb-transition-persist` — the client router lifts it
    // whole across a swap, so a marker there would go stale after navigating
    // to a docs page. bodyEnd has no persist key, so it is discarded and
    // freshly re-rendered per route like the rest of the body.
    bodyEnd: (
      <>
        <BodyEndIslands basePath={ctx.base} />
        <div hidden data-sg-engine-route />
      </>
    ),
    navNodes,
    sidebarToggle: Boolean(routeCtx.settings.sidebarToggle),
    enableClientRouter: Boolean(routeCtx.settings.dynamicPageTransition),
    noindex: Boolean(routeCtx.settings.noindex),
    dataThemePack: themePackSsrSlug,
  };
}
