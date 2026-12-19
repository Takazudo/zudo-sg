import { describe, expect, it } from "vitest";
import { renderSsr } from "../../__tests__/helpers/zudo-react.js";
import { CollectionCard, CollectionGrid, CollectionUsage, CollectionVariantNav, collectionSizeCss, renderCollectionItems } from "../collection-view.js";
import { validateCollections } from "../validate.js";

const [collection] = validateCollections([
  {
    slug: "glyphs",
    title: "Glyphs",
    description: "Small marks.",
    groupOrder: ["arrows"],
    variants: [
      { id: "line", label: "Line" },
      { id: "solid", label: "Solid" },
    ],
    snippets: [{ label: "Import", template: 'import g from "glyphs/{variant}/{id}";' }],
    items: [
      { id: "star", label: "Star", altLabels: [{ lang: "ja", text: "星" }], keywords: ["favorite", "お気に入り"], group: "shapes" },
      { id: "arrow-up", label: "Arrow up", group: "arrows" },
      { id: "dot", label: "Dot" },
    ],
    render: (item: { id: string }, { variant }: { variant: string | null }) =>
      item.id === "dot" && variant === "solid"
        ? null
        : item.id === "star"
          ? <svg viewBox="0 0 24 24" data-art={`${item.id}-${variant}`}><path d="M0 0" /></svg>
          : { html: `<svg viewBox="0 0 24 24" data-art="${item.id}-${variant}"></svg>` },
  },
]);

describe("collection SSR markup", () => {
  it("renders every drawable item as a link cell with its id, label and search data, grouped in order", () => {
    const items = renderCollectionItems(collection!, "line");
    const html = renderSsr(<CollectionGrid collection={collection!} variant="line" items={items} label="Glyphs, Line" />);
    expect(html).toContain('aria-label="Glyphs, Line"');
    expect(html.indexOf('data-group="arrows"')).toBeLessThan(html.indexOf('data-group="shapes"'));
    expect(html).toContain('href="#item-star"');
    expect(html).toContain('id="item-star"');
    expect(html).toContain('data-art="star-line"');
    expect(html).toContain('data-art="arrow-up-line"');
    expect(html).toContain('data-keywords="[&quot;favorite&quot;,&quot;お気に入り&quot;]"');
    expect(html).toContain('data-alt="[{&quot;lang&quot;:&quot;ja&quot;,&quot;text&quot;:&quot;星&quot;}]"');
    expect(html).toContain('<span class="sg-coll-sr">star, Star</span>');
    expect(html).toContain('<span class="sg-coll-id" aria-hidden="true">star</span>');
    expect(html).toMatch(/<span[^>]*data-sg-coll-art[^>]*aria-hidden="true"/);
    // The empty state ships hidden; no item is hidden server-side.
    expect(html).toMatch(/data-sg-coll-empty[^>]*hidden/);
  });

  it("shows escaped notes and separate base-aware references in the initial HTML", () => {
    const [notes] = validateCollections([{
      slug: "marks",
      title: "Marks",
      items: [
        { id: "mark", label: "A < B", description: "<script>note</script>", reference: { label: "Card & link", href: "/components/card#story" } },
        { id: "badge", label: "Badge", reference: { label: "Design", href: "https://example.org/badge" } },
      ],
      render: () => <span>★</span>,
    }]);
    const html = renderSsr(<CollectionGrid collection={notes!} variant={null} label="Marks"
      items={renderCollectionItems(notes!, null)} withBase={(path) => `/docs${path}`} />);
    expect(html).toContain('class="sg-coll-label">A &lt; B</span>');
    expect(html).toContain('class="sg-coll-note">&lt;script&gt;note&lt;/script&gt;</span>');
    expect(html).not.toContain("<script>");
    expect(html).toMatch(/<\/a><a [^>]*href="\/docs\/components\/card#story"/);
    expect(html).toContain("Card &amp; link");
    expect(html).toContain('href="https://example.org/badge"');
  });

  it("drops items the renderer returns null for in that variant", () => {
    expect(renderCollectionItems(collection!, "solid").map((r) => r.item.id)).toEqual(["star", "arrow-up"]);
  });

  it("renders variant links with aria-current and the usage templates with <id>", () => {
    const nav = renderSsr(<CollectionVariantNav collection={collection!} current="solid" hrefFor={(v) => `/base/glyphs/${v}`} />);
    expect(nav).toContain('href="/base/glyphs/line"');
    expect(nav).toMatch(/href="\/base\/glyphs\/solid"[^>]*aria-current="page"|aria-current="page"[^>]*href="\/base\/glyphs\/solid"/);
    const usage = renderSsr(<CollectionUsage collection={collection!} variant="solid" />);
    expect(usage).toContain('<code>import g from "glyphs/solid/&lt;id&gt;";</code>');
  });

  it("renders the catalog card with sample artwork and counts", () => {
    const card = renderSsr(<CollectionCard collection={collection!} href="/collections/glyphs" />);
    expect(card).toContain('href="/collections/glyphs"');
    expect(card).toContain("3 items · 2 variants");
    expect(card).toContain('data-art="star-line"');
  });
});

describe("collectionSizeCss", () => {
  it("emits the default as a rule the persisted size can override", () => {
    const css = collectionSizeCss([20, 32], 20);
    expect(css.startsWith(".sg-coll[data-sg-coll-page]{--sg-coll-art-n:20}")).toBe(true);
    expect(css).toContain(':root[data-sg-coll-size="32"] .sg-coll{--sg-coll-art-n:32}');
  });

  it("omits the default rule when none is given", () => {
    expect(collectionSizeCss([24])).toBe(':root[data-sg-coll-size="24"] .sg-coll{--sg-coll-art-n:24}');
  });
});
