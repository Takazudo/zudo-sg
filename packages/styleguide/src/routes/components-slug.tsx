// Injected at `sgContext.routes.componentsSlug` — the component detail page.
// zfb extracts `paths()` from this `.tsx` source by AST (one route per story).
//
// One DetailWorkbench island owns the page toolbar (theme / viewport / layout
// / code panel / preview tokens) and one isolated preview iframe per variant;
// the CodePanel island sits in the right region. Both receive the same
// base-prefixed preview URL (VariantFrame builds iframe `src` from it; the
// code panel's CSS injection selects iframes by it). The optional co-located
// component MDX doc renders as a trailing section.
//
// Descriptor entries may opt into source text without supplying render functions.
// Source-less entries retain their workbench-only behavior.

import type { Description } from "@takazudo/zfb/zudo-react";
import type { JSX } from "@takazudo/zfb/zudo-react/jsx-runtime";
import { Island } from "@takazudo/zfb";
import type { PageContext, PreparedEntry, StaticPropsContext } from "@takazudo/zfb/content";
import { makeAdmonition } from "@takazudo/zudo-doc/content-admonition";
import { StyleguideLayout } from "../chrome/index.js";
import { CodePanel, type CodePanelVariant } from "../code-panel/index.js";
import TestsPanel from "../testing/tests-panel.js";
import { DetailWorkbench } from "../preview/index.js";
import { buildFrameTokenPolicy } from "../token-tweak/index.js";
import { tabs, variants } from "virtual:zudo-sg-preview-token-panel";
import { resolveComponentDoc } from "../registry/index.js";
import { componentHref } from "../sg-routes.js";
import { chromeProps } from "./_chrome.js";
import { ctx, withBase } from "./_context.js";
import { registry } from "./_registry.js";

export const frontmatter = { title: "Component" };

interface SlugProps {
  slug: string;
  prepared?: PreparedEntry;
}

/** Admonition tags emitted by `:::note` directives / github alerts inside component docs. */
const componentDocMdxComponents = {
  Note: makeAdmonition("note"),
  Tip: makeAdmonition("tip"),
  Info: makeAdmonition("info"),
  Warning: makeAdmonition("warning"),
  Danger: makeAdmonition("danger"),
  Caution: makeAdmonition("caution"),
  Important: makeAdmonition("important"),
};

export function paths(): Array<{ params: { slug: string }; props: SlugProps }> {
  return registry.getAllSlugs().map((slug) => ({ params: { slug }, props: { slug } }));
}

export async function getStaticProps({ content, props }: StaticPropsContext) {
  const slug = typeof props.slug === "string" ? props.slug : "";
  const entry = registry.getStoryBySlug(slug);
  const storyEntry = entry?.source === "module" ? entry.storyEntry : undefined;
  const docRef = storyEntry ? resolveComponentDoc(storyEntry.path, ctx.componentDocs) : null;
  if (!docRef) return { props: {} };
  const meta = await content.get(docRef.collection, docRef.id);
  if (!meta) return { props: {} };
  return { props: { prepared: await content.prepare(meta.ref) } };
}

export default async function ComponentsSlugRoute(
  props: SlugProps & { params: { slug: string } },
  { content }: PageContext,
): Promise<JSX.Element> {
  const slug = props.slug ?? props.params.slug;
  const entry = registry.getStoryBySlug(slug);
  // `externalPreviewUrl` (issue #884) replaces the in-engine preview route
  // when the host serves its own preview document — same-shape `previewUrl`
  // either way, so DetailWorkbench and the code panel need no branching.
  const previewUrl = withBase(ctx.externalPreviewUrl ?? ctx.routes.componentsPreview);
  const chrome = await chromeProps(content, {
    pageTitle: entry ? entry.title : "Not found",
    path: componentHref(ctx.routes, slug),
    activeSlug: slug,
  });

  if (!entry) {
    return (
      <StyleguideLayout {...chrome} activeSlug={slug} codePanel={null}>
        <p class="text-sg-muted">Story not found: {slug}</p>
      </StyleguideLayout>
    );
  }

  const storyEntry = entry.source === "module" ? entry.storyEntry : undefined;

  let codePanel: Description | null = null;
  const panelVariants: CodePanelVariant[] = storyEntry
    ? storyEntry.variants.map((v) => ({
      exportName: v.exportName,
      name: v.name,
      source: v.story.source ?? storyEntry.meta.usage,
    }))
    : entry.variants.flatMap((v) => v.source === undefined ? [] : [{
      exportName: v.exportName, name: v.name, source: v.source.code,
    }]);
  if (panelVariants.length > 0) {
    const codePanelIsland = (
      <Island when="load">
        <CodePanel
          storyTitle={entry.title}
          variants={panelVariants}
          previewUrl={previewUrl}
          slug={slug}
        />
      </Island>
    );
    codePanel = (
      <aside id="sg-code-panel" class="sg-code-panel" aria-label="Code panel">
        <div
          class="sg-code-panel-resizer"
          data-sg-code-panel-resizer
          role="separator"
          aria-label="Resize code panel"
          aria-orientation="vertical"
          tabindex={0}
        />
        {codePanelIsland}
      </aside>
    );
  }

  // Prepared in getStaticProps from the story's co-located MDX (`content.get` + `prepare`).
  const prepared = props.prepared;
  const previewRoute = storyEntry?.meta.previewRoute;

  // `when: "load"`: the toolbar is the page's primary control surface; each
  // iframe is `loading="lazy"`, so below-the-fold previews still defer.
  //
  // The engine's own detail route opts the two toolbar groups that default OFF
  // (#883, issue #872) back in explicitly, matching what this route actually
  // mounts: `codePanel` only when real source variants mount a CodePanel —
  // and `tokenPanel` following `ctx.previewTokenPanel`, so the button is absent
  // rather than dead when no `zdtpApplyProxy.tabsModule` is wired.
  // `selection`/`theme` are passed at their pre-#883 defaults, unconditionally,
  // to keep this route's behavior spelled out rather than implicit.
  const workbench = (
    <Island when="load">
      <DetailWorkbench
        slug={slug}
        previewUrl={previewUrl}
        testing={Boolean(ctx.testing)}
        runtime={ctx.externalPreviewRuntime ?? "legacy"}
        tokenPolicy={buildFrameTokenPolicy({ tabs, variants })}
        variants={entry.variants.map((v) => ({
          exportName: v.exportName,
          name: v.name,
          ...(v.controls ? { controls: v.controls } : {}),
        }))}
        selection={{ mode: "all" }}
        theme={{ mode: "toolbar" }}
        toolbar={{ codePanel: codePanel !== null, tokenPanel: ctx.previewTokenPanel }}
      />
    </Island>
  );

  return (
    <StyleguideLayout {...chrome} activeSlug={slug} codePanel={codePanel} contentWide>
      <div
        data-sg-build={ctx.testing?.buildId}
        data-sg-external-build={ctx.testing?.externalBuildId}
        data-sg-digest={ctx.testing?.digest}
        data-sg-preview={ctx.testing && previewUrl}
        data-sg-runtime={ctx.testing && (ctx.externalPreviewUrl ? ctx.externalPreviewRuntime : "native")}
      >
        <header class="mb-vsp-lg max-w-[56rem]">
          <h1 class="text-2xl font-bold text-sg-fg">{entry.title}</h1>
          <p class="mt-vsp-xs text-sg-muted">{entry.description}</p>
          <span class="mt-vsp-xs inline-block rounded-full border border-sg-border px-hsp-sm py-vsp-3xs text-caption leading-normal text-sg-muted">
            {entry.category}
          </span>
        </header>

        {previewRoute && (
          <section class="mb-vsp-xl max-w-[56rem] rounded-md border border-sg-border bg-sg-surface-2 p-hsp-md">
            <h2 class="mb-vsp-2xs text-small font-semibold uppercase tracking-wide text-sg-muted">Live demo</h2>
            <a
              href={withBase(previewRoute)}
              class="text-sm font-medium text-sg-accent underline underline-offset-2"
            >
              Open live demo →
            </a>
          </section>
        )}

        {workbench}

        {ctx.testing?.cases.some(c => c.slug === slug) && (
          <Island when="load">
            <TestsPanel catalog={ctx.testing} slug={slug} />
          </Island>
        )}

        {prepared && (
          <section class="mt-vsp-xl border-t border-sg-border pt-vsp-xl">
            <div class="zd-content max-w-[56rem]">
              <prepared.Content components={componentDocMdxComponents} />
            </div>
          </section>
        )}
      </div>
    </StyleguideLayout>
  );
}
