/**
 * Markdown/MDX catch-all route.
 *
 * Uses the REQUIRED catch-all form `[...slug]`, not the optional
 * `[[...slug]]` — the optional form double-matches `/`, which is forbidden
 * (and `/` is `pages/index.tsx`'s job anyway).
 *
 * Enumerates every entry in the `content` collection and generates one page
 * per slug. With zero content (#233 hasn't landed yet), `paths()` returns an
 * empty array and the build simply emits no routes from this file — that's
 * expected, not an error.
 */
import type { EntryMeta, PageContext, PathsContext, PreparedEntry, StaticPropsContext } from "@takazudo/zfb/content";
import { Island } from "@takazudo/zfb";
import DefaultLayout from "../layouts/default";
import { Container } from "@zudo-sg/demo-ui/src/shared/container/container.tsx";
import { mdxComponents } from "./_mdx-components";
import { newsListFor } from "./_mdx-content-sections";
import { normalizeSlug, deriveLineKey, loadSiteTree } from "../lib/site-tree";
import { loadNews } from "../lib/news";
import type { ContentData } from "../lib/content-schema";

// The mock forms' enhancer islands (ContactForm on content/contact/index.mdx,
// RecruitEntryForm on content/recruit/*.mdx) find their target markup via a
// document-wide `[data-contact-form]`/`[data-recruit-form]` query (see each
// enhancer's own header comment) rather than DOM nesting, so mounting both
// unconditionally on every content page is safe — a page without either
// form's markup just runs a no-op query.
import ContactFormEnhancer from "@zudo-sg/demo-ui/src/forms/contact-form/contact-form-enhancer.tsx";
import RecruitFormEnhancer from "@zudo-sg/demo-ui/src/forms/recruit-entry-form/recruit-form-enhancer.tsx";

export async function paths({ content }: PathsContext) {
  const entries = await content.list<string, ContentData>("content");
  return [...entries].map((entry) => {
    // Serve `foo/index` at `/foo` (directory-index convention) — the raw
    // id would otherwise 404 at the link target `/foo`.
    const slug = normalizeSlug(entry.id);
    return {
      params: { slug: slug.split("/") },
      props: { entry, slug },
    };
  });
}

export async function getStaticProps({ content, props }: StaticPropsContext) {
  const entry = (props as { entry?: EntryMeta<ContentData> }).entry;
  if (!entry) return { props: {} };
  return { props: { prepared: await content.prepare<ContentData>(entry.ref) } };
}

type Props = {
  prepared: PreparedEntry<ContentData>;
  /** Normalized slug (index stripped) — used for breadcrumbs/active-nav. */
  slug: string;
};

export default async function ContentPage({ prepared, slug }: Props, { content }: PageContext) {
  const { title, description } = prepared.meta.data;
  const line = deriveLineKey(slug);
  const tree = await loadSiteTree(content, line);
  const news = await loadNews(content);
  const components = { ...mdxComponents, NewsList: newsListFor(news) };
  // Derived purely from the slug prefix (`lines/<key>/...`) — see
  // lib/site-tree.ts's module doc for why there's no registry lookup yet.
  // A business-line landing page's own MDX body supplies the visual <h1> +
  // lead (once #233/#234 add that content); showing the frontmatter
  // title/description here too would double up the heading and lead.
  const isLineIndex = line !== undefined && normalizeSlug(slug) === `lines/${line}`;

  return (
    <DefaultLayout title={title ?? slug} description={description} slug={slug} line={line} sections={tree.sections}>
      <Container as="article" class="py-vsp-xl">
        {title && !isLineIndex && <h1 class="text-heading font-bold text-fg">{title}</h1>}
        {description && !isLineIndex && (
          <p class="mt-vsp-sm text-title text-fg">{description}</p>
        )}
        <div class="zd-content mt-vsp-lg">
          <prepared.Content components={components} />
        </div>
      </Container>

      <Island when="load" ssrFallback={null}>
        <ContactFormEnhancer />
      </Island>
      <Island when="load" ssrFallback={null}>
        <RecruitFormEnhancer />
      </Island>
    </DefaultLayout>
  );
}
