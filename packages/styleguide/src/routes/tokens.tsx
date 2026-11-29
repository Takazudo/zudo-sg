// Injected at `sgContext.routes.tokens` — the declared-defaults design-token
// dashboards. The manifest arrives through `virtual:zudo-sg-tokens` (routes
// plugin `tokensManifestModule` = `zudo-sg.config.mjs` `tokens.manifestOut`);
// without one (no `tokens` config) the page renders its header and an empty-state note.

import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import type { PageContext } from "@takazudo/zfb/content";
import { Island } from "@takazudo/zfb";
import themePackCatalog from "@takazudo/zudo-doc/catalog";
import { resolveRampRef } from "@takazudo/zudo-doc/color-scheme-utils";
import { resolveConfiguredThemePack } from "@takazudo/zudo-doc/theme-packs-registry";
import { tokensManifest } from "virtual:zudo-sg-tokens";
import { StyleguideLayout } from "../chrome/index.js";
import { TOKENS_SLUG } from "../registry/index.js";
import { buildUiTokenTabs, createTokenDashboards } from "../token-dashboard/index.js";
import PreviewTokensButton from "../token-tweak/preview-tokens-button.js";
import { chromeProps, colorSchemes, settings } from "./_chrome.js";
import { ctx } from "./_context.js";

export const frontmatter = { title: "Design Tokens" };

/**
 * Per-mode dashboard chrome colors (`--zdtp-dashboard-{light,dark}-{bg,fg}`).
 *
 * A theme pack with a stylesheet paints the page from its own palette, so the
 * dashboards follow that pack's preview swatches. Classic (and a host with no
 * pack stylesheet) keeps the color-scheme ramps. `undefined` when the host
 * passed no `colorSchemes` and no styled pack is active.
 */
function buildDashboardChromeStyle(): Record<string, string> | undefined {
  const slug = resolveConfiguredThemePack({
    themePack: settings.themePack,
    colorMode: settings.colorMode,
    customColorSchemes: Boolean(colorSchemes),
  });
  const pack = themePackCatalog.packs.find((entry) => entry.slug === slug);
  if (pack?.hasStylesheet) {
    const { light, dark } = pack.meta.preview;
    return {
      "--zdtp-dashboard-light-bg": light.bg,
      "--zdtp-dashboard-light-fg": light.fg,
      "--zdtp-dashboard-dark-bg": dark.bg,
      "--zdtp-dashboard-dark-fg": dark.fg,
    };
  }

  const schemes = colorSchemes;
  if (!schemes) return undefined;
  const entries: Array<[string, string]> = [];
  for (const mode of ["light", "dark"] as const) {
    const schemeName = settings.colorMode ? settings.colorMode[`${mode}Scheme`] : settings.colorScheme;
    const scheme = schemes[schemeName];
    if (!scheme) return undefined;
    for (const role of ["bg", "fg"] as const) {
      entries.push([`--zdtp-dashboard-${mode}-${role}`, resolveRampRef(scheme.map[role], scheme.ramps)]);
    }
  }
  return Object.fromEntries(entries);
}

export default async function TokensRoute(_props: unknown, { content }: PageContext): Promise<JSX.Element> {
  // Gated on `ctx.previewTokenPanel` (issue #872): with no `zdtpApplyProxy.tabsModule`
  // wired, `PreviewTokenPanelBootstrap` no-ops and this button would dispatch to
  // nothing.
  const previewTokensButton = ctx.previewTokenPanel
    ? <Island when="load"><PreviewTokensButton /></Island>
    : null;

  return (
    <StyleguideLayout
      {...await chromeProps(content, { pageTitle: "Design Tokens", path: ctx.routes.tokens, activeSlug: TOKENS_SLUG, hideSidebar: true })}
      activeSlug={TOKENS_SLUG}
      hideSidebar
    >
      <div>
        <header class="mb-vsp-lg max-w-[56rem]">
          <h1 class="text-heading font-bold mb-vsp-2xs">Design tokens</h1>
          <p class="mt-vsp-xs mb-vsp-sm text-sg-muted">
            Declared defaults{ctx.uiPackageName ? <> for <code>{ctx.uiPackageName}</code></> : null}, shown as
            light, dark, and shared token references. Open Preview tokens to edit the component previews; these
            reference dashboards stay unchanged.
          </p>
          {previewTokensButton}
        </header>
        {tokensManifest
          ? createTokenDashboards(tokensManifest, buildUiTokenTabs(tokensManifest), {
              chromeStyle: buildDashboardChromeStyle(),
            })
          : (
            <p class="text-sg-muted" data-zudo-sg-tokens-empty>
              No design-token manifest is configured. Add <code>tokens</code> to <code>zudo-sg.config.mjs</code> and
              run <code>zudo-sg gen-token-manifest</code> to render the dashboards here.
            </p>
          )}
      </div>
    </StyleguideLayout>
  );
}
