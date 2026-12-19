// The demo draws these as text. Import the same characters the stories render.
import { defineCollection } from "@takazudo/zudo-sg/collections";
import { BRAND_MARK, CLOSE_GLYPH, DISCLOSURE_GLYPH, SEARCH_GLYPH } from "@zudo-sg/demo-ui/src/chrome/glyphs.ts";
import { EXTERNAL_GLYPH, INTERNAL_GLYPH } from "@zudo-sg/demo-ui/src/shared/external-link/external-link.ts";

const header = { label: "SiteHeader", href: "/components/site-header" };
const menu = { label: "SiteNav", href: "/components/site-nav" };
const sections = { label: "SectionNav", href: "/components/section-nav" };

export const collections = [
  defineCollection({
    slug: "icons",
    title: "Project Icons",
    description: "The demo uses text glyphs for its header, menu and section links. Open a story to see each one in context.",
    reference: { label: "Browse more icons at Zudo Icons", href: "https://zudo-icons.zudolab.dev/browse/fine-line/?icon=brush" },
    explorer: false,
    groupOrder: ["Header and menu", "Destinations"],
    items: [
      {
        id: "search",
        glyph: SEARCH_GLYPH,
        label: "Search",
        altLabels: [{ lang: "ja", text: "検索" }],
        group: "Header and menu",
        description: "Opens the search field in the desktop header.",
        reference: header,
      },
      {
        id: "disclosure",
        glyph: DISCLOSURE_GLYPH,
        label: "Expand section",
        altLabels: [{ lang: "ja", text: "セクションを開く" }],
        group: "Header and menu",
        description: "Rotates when a menu section opens to reveal its child links.",
        reference: menu,
      },
      {
        id: "close-menu",
        glyph: CLOSE_GLYPH,
        label: "Close menu",
        altLabels: [{ lang: "ja", text: "メニューを閉じる" }],
        group: "Header and menu",
        description: "Closes the mobile drawer without leaving the current page.",
        reference: menu,
      },
      {
        id: "home",
        glyph: BRAND_MARK,
        label: "Home mark",
        altLabels: [{ lang: "ja", text: "ホーム" }],
        group: "Destinations",
        description: "Identifies the link back to the corporate home beside the brand name.",
        reference: header,
      },
      {
        id: "internal-link",
        glyph: INTERNAL_GLYPH,
        label: "Internal link",
        altLabels: [{ lang: "ja", text: "サイト内リンク" }],
        group: "Destinations",
        description: "Follows “Learn more” on cards that lead to another section of the site.",
        reference: sections,
      },
      {
        id: "external-link",
        glyph: EXTERNAL_GLYPH,
        label: "External link",
        altLabels: [{ lang: "ja", text: "外部リンク" }],
        group: "Destinations",
        description: "Follows “Visit site” on the Recruit card to signal a new tab.",
        reference: sections,
      },
    ],
    // Match SectionNav's text font for the outbound arrow (some system UI fonts lack it).
    render: (item) => <span class={item.glyph === EXTERNAL_GLYPH ? "font-mono" : undefined}>{item.glyph}</span>,
  }),
];
