// @vitest-environment happy-dom
// Catalogue gallery contracts (#540, moved into the engine package by #653).
//
// The framing model is split across TypeScript (which viewport width a
// category gets, how the snapshot is scoped) and CSS (the scale and fit rule),
// so this file checks BOTH halves and the seam between
// them.
//
// This package must not reach into a host's real story registry (`@/…` is a
// host-only alias — see scripts/check-no-host-alias.mjs), so the rendering
// tests below build synthetic `StoryEntry` fixtures instead of importing a
// real 72-component catalogue. A host that wires the real registry through
// `ComponentThumb` is responsible for its own "every tile shows something"
// regression coverage against its actual story set.

import { getScope, signal } from "@takazudo/zfb/zudo-react";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSsr as render } from "../../__tests__/helpers/zudo-react.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Story, StoryModule } from "../../stories/types.js";
import { createRegistry } from "../../registry/registry.js";
import {
  ATOM_SCALE_CATEGORIES,
  ComponentThumb,
  THUMB_OPT_OUTS,
  THUMB_VIEWPORT_W,
  THUMB_VIEWPORT_W_ATOM,
  scopeThumbHtml,
  thumbIdPrefix,
  thumbScale,
  thumbViewportWidth,
} from "../component-thumb.js";
import {
  ATTR_TILE_SIZE,
  DEFAULT_TILE_SIZE,
  LS_TILE_SIZE,
  TILE_SIZES,
  TILE_SIZE_RESTORE_SCRIPT,
  applyTileSize,
  isTileSize,
  readTileSize,
} from "../tile-size.js";

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../../");
const galleryCss = readFileSync(resolve(PKG_ROOT, "styles.css"), "utf8");

/** Fragment-only id references. External sprite URLs are not in this set. */
function localFragmentRefs(html: string): string[] {
  const refs: string[] = [];
  for (const match of html.matchAll(/(?:\shref|\sxlink:href)=(["'])#([^"']+)\1/gi)) {
    refs.push(match[2] ?? "");
  }
  for (const match of html.matchAll(/url\(\s*(["']?)#([^)"']+)\1\s*\)/g)) {
    refs.push(match[2] ?? "");
  }
  for (const match of html.matchAll(
    /\s(?:for|form|list|headers|aria-controls|aria-labelledby|aria-describedby|aria-details|aria-owns|aria-activedescendant)=(["'])([^"']+)\1/g,
  )) {
    for (const part of (match[2] ?? "").split(/\s+/)) if (part) refs.push(part);
  }
  return refs.filter(Boolean);
}

function idsIn(html: string): Set<string> {
  return new Set([...html.matchAll(/\sid=(["'])([^"']+)\1/gi)].map((match) => match[2] ?? ""));
}

/** Build a minimal one-variant story fixture. */
function story(name: string, render_: Story["render"] = () => <button>x</button>): Story {
  return { name, render: render_ };
}

function storyModule(title: string, category: string, variants: Record<string, Story>): StoryModule {
  return { default: { title, category, description: "", usage: "" }, ...variants };
}

function fixtureRegistry(modules: Readonly<Record<string, StoryModule>>) {
  return createRegistry(modules);
}

describe("thumbnail geometry", () => {
  it("lays atom-scale categories out at the narrow virtual viewport", () => {
    for (const category of ATOM_SCALE_CATEGORIES) {
      expect(thumbViewportWidth(category)).toBe(THUMB_VIEWPORT_W_ATOM);
    }
    expect(thumbViewportWidth("Landing")).toBe(THUMB_VIEWPORT_W);
    expect(thumbViewportWidth("Navigation")).toBe(THUMB_VIEWPORT_W);
    expect(THUMB_VIEWPORT_W_ATOM).toBeLessThan(THUMB_VIEWPORT_W);
  });

  it("scales a virtual viewport down onto the track it was sized for", () => {
    const [compact, large] = TILE_SIZES;
    // At the nominal track width the component lays out at exactly its virtual
    // width — that is what "scaled, never squeezed" means here.
    expect(thumbScale(compact!.trackMin, THUMB_VIEWPORT_W)).toBeCloseTo(272 / 720, 6);
    expect(thumbScale(large!.trackMin, THUMB_VIEWPORT_W)).toBeCloseTo(400 / 720, 6);
    // Atoms reach 1:1 in Large rather than being blown up past their layout.
    expect(thumbScale(large!.trackMin, THUMB_VIEWPORT_W_ATOM)).toBe(1);
    // Every combination shrinks or holds; none magnifies.
    for (const { trackMin } of TILE_SIZES) {
      for (const viewport of [THUMB_VIEWPORT_W, THUMB_VIEWPORT_W_ATOM]) {
        expect(thumbScale(trackMin, viewport)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("keeps the CSS scale formula and track sizes in step with TILE_SIZES", () => {
    expect(galleryCss).toContain(
      "--sg-thumb-scale: calc(var(--sg-tile-min-n) / var(--sg-thumb-vw-n))",
    );
    expect(galleryCss).toMatch(
      new RegExp(`--sg-tile-min-n:\\s*${TILE_SIZES[0]!.trackMin};`),
    );
    expect(galleryCss).toMatch(
      new RegExp(
        `\\[data-sg-tile-size="${TILE_SIZES[1]!.id}"\\][\\s\\S]*?--sg-tile-min-n:\\s*${TILE_SIZES[1]!.trackMin};`,
      ),
    );
    expect(galleryCss).toMatch(
      new RegExp(`--sg-thumb-vw-n:\\s*${THUMB_VIEWPORT_W};`),
    );
  });

  it("decides fit at full scale by giving both boxes the same aspect ratio", () => {
    // The tile slot and the virtual viewport share `16 / 10`, so the viewport's
    // height is the exact pre-image of the slot's. That is what lets
    // `align-content: safe center` centre a component that fits and fall back
    // to `start` — top-anchored, never cropped at both ends — for one that
    // does not, with no measurement and no JavaScript.
    expect(galleryCss.match(/aspect-ratio:\s*16\s*\/\s*10;/g)?.length).toBeGreaterThanOrEqual(2);
    const inner = galleryCss.slice(galleryCss.indexOf(".sg-thumb-inner"));
    expect(inner).toContain("align-content: start;");
    expect(inner).toContain("align-content: safe center;");
    expect(inner.indexOf("align-content: start;")).toBeLessThan(
      inner.indexOf("align-content: safe center;"),
    );
    expect(inner).toContain("transform: scale(var(--sg-thumb-scale))");
    expect(inner).toContain("width: calc(100% / var(--sg-thumb-scale))");
  });
});

describe("palette scope", () => {
  it("leaves host semantic colors to the host", () => {
    expect(galleryCss).not.toContain(".sg-thumb[data-sg-preview-scope] {");
    expect(galleryCss).not.toContain("--palette-neutral-");
    expect(galleryCss).not.toContain("--palette-accent-");
  });
});

describe("snapshot scoping", () => {
  it("namespaces ids and every attribute that references one", () => {
    const html =
      '<input id="nav-toggle"><label for="nav-toggle">x</label>' +
      '<div aria-labelledby="a b" aria-controls="nav-drawer"></div>';
    const out = scopeThumbHtml(html, "sgt-site-nav-");
    expect(out).toContain('id="sgt-site-nav-nav-toggle"');
    expect(out).toContain('for="sgt-site-nav-nav-toggle"');
    expect(out).toContain('aria-labelledby="sgt-site-nav-a sgt-site-nav-b"');
    expect(out).toContain('aria-controls="sgt-site-nav-nav-drawer"');
  });

  it("namespaces fragment references without mangling empty or absolute ones", () => {
    const out = scopeThumbHtml(
      '<a href="#top">t</a><a href="#">n</a><a href="/docs">d</a>' +
        '<svg><rect fill="url(#grad)" /></svg>',
      "p-",
    );
    expect(out).toContain('href="#p-top"');
    expect(out).toContain('href="#"');
    expect(out).toContain('href="/docs"');
    expect(out).toContain("url(#p-grad)");
  });

  it("drops script blocks so no story can ship bytes that run on the catalogue", () => {
    const out = scopeThumbHtml(
      '<div><script type="application/json" data-search-index>[{"a":1}]</script><p>kept</p></div>',
      "p-",
    );
    expect(out).not.toContain("<script");
    expect(out).not.toContain("data-search-index");
    expect(out).toContain("<p>kept</p>");
  });

  it("drops style blocks, which are both invalid here and page-global", () => {
    const out = scopeThumbHtml(
      '<div><style>.zui-nav-story-frame nav { position: absolute; }</style><nav>kept</nav></div>',
      "p-",
    );
    expect(out).not.toContain("<style");
    expect(out).not.toContain("zui-nav-story-frame");
    expect(out).toContain("<nav>kept</nav>");
  });

  it("leaves attributes that merely end in id alone", () => {
    expect(scopeThumbHtml('<b data-testid="x"></b>', "p-")).toContain(
      'data-testid="x"',
    );
  });

  it("gives each story its own namespace", () => {
    expect(thumbIdPrefix("site-nav")).not.toBe(thumbIdPrefix("nav-enhancer"));
  });
});

describe("unreferenced svg symbols", () => {
  it("drops sprite symbols the snapshot never references and scopes the one it does", () => {
    const bulky = "M".repeat(8000);
    const out = scopeThumbHtml(
      "<svg>" +
        `<symbol id="logo" viewBox="0 0 24 24"><path d="${bulky}"/></symbol>` +
        '<symbol\n  viewBox="0 0 10 10"\n  id="mark"><path d="M1"/></symbol>' +
        "</svg>" +
        '<svg><use href="#mark"/></svg>',
      "p-",
    );
    expect(out).not.toContain(bulky);
    expect(out).not.toContain("logo");
    expect(out).toContain('id="p-mark"');
    expect(out).toContain('href="#p-mark"');
    expect(out).toContain('d="M1"');
    expect(out.length).toBeLessThan(bulky.length);
  });

  it("keeps a symbol referenced only through another kept symbol", () => {
    const out = scopeThumbHtml(
      "<svg>" +
        '<symbol id="a"><use href="#b"/></symbol>' +
        '<symbol id="b"><use href="#c"/></symbol>' +
        '<symbol id="c"><path d="M2"/></symbol>' +
        '<symbol id="d"><path d="DROPME"/></symbol>' +
        "</svg>" +
        '<use href="#a"/>',
      "p-",
    );
    expect(out).toContain('id="p-a"');
    expect(out).toContain('id="p-b"');
    expect(out).toContain('id="p-c"');
    expect(out).toContain('href="#p-a"');
    expect(out).toContain('href="#p-b"');
    expect(out).toContain('href="#p-c"');
    expect(out).not.toContain("DROPME");
    expect(out).not.toContain('id="d"');
    expect(out).not.toContain('id="p-d"');
  });

  it("keeps a symbol referenced by xlink:href and namespaces that reference", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="mark"><path/></symbol><symbol id="other"><path d="NO"/></symbol></svg>' +
        '<use xlink:href="#mark"/>',
      "p-",
    );
    expect(out).toContain('xlink:href="#p-mark"');
    expect(out).toContain('id="p-mark"');
    expect(out).not.toContain("NO");
  });

  it("keeps a symbol when the tile points at an id defined inside it", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="unused"><linearGradient id="grad"><stop/></linearGradient></symbol></svg>' +
        '<rect fill="url(#grad)"/>',
      "p-",
    );
    expect(out).toContain("<symbol");
    expect(out).toContain('id="p-grad"');
    expect(out).toContain("url(#p-grad)");
    expect(out).toContain("<linearGradient");
  });

  it("drops an unused symbol and leaves a referenced non-symbol def in place", () => {
    const out = scopeThumbHtml(
      "<svg><defs>" +
        '<linearGradient id="grad"><stop/></linearGradient>' +
        '<symbol id="unused"><path d="NO"/></symbol>' +
        '</defs><rect fill="url(#grad)"/></svg>',
      "p-",
    );
    expect(out).toContain('id="p-grad"');
    expect(out).toContain("url(#p-grad)");
    expect(out).toContain("<linearGradient");
    expect(out).not.toContain("NO");
    expect(out).not.toContain("<symbol");
  });

  it("keeps every copy when duplicate symbol ids are referenced", () => {
    const out = scopeThumbHtml(
      '<symbol id="mark">one</symbol><symbol id="mark">two</symbol><use href="#mark"/>',
      "p-",
    );
    expect(out).toContain(">one</symbol>");
    expect(out).toContain(">two</symbol>");
  });

  it("reads single-quoted ids and fragment references", () => {
    const out = scopeThumbHtml(
      "<svg><symbol id='mark'><path d='M4'/></symbol><symbol id='no'><path d='NO'/></symbol></svg>" +
        "<use href='#mark'/>",
      "p-",
    );
    expect(out).toContain("id='p-mark'");
    expect(out).toContain("href='#p-mark'");
    expect(out).not.toContain("NO");
  });

  it("drops a symbol that was only referenced from a stripped style or script", () => {
    const out = scopeThumbHtml(
      '<style>svg { fill: url(#mark); }</style>' +
        '<script>const raw = "<symbol id=\\"mark\\"></symbol>";</script>' +
        '<symbol id="mark"><path d="NO"/></symbol>',
      "p-",
    );
    expect(out).not.toContain("<style");
    expect(out).not.toContain("<script");
    expect(out).not.toContain("NO");
    expect(out).not.toContain("<symbol");
  });

  it("does not delete markup when a symbol tag is unclosed", () => {
    const out = scopeThumbHtml(
      '<symbol id="open"><path d="KEEP"/><p id="x">after</p>',
      "p-",
    );
    expect(out).toContain('d="KEEP"');
    expect(out).toContain('id="p-open"');
    expect(out).toContain('<p id="p-x">after</p>');
  });

  it("does not delete nested symbols", () => {
    const out = scopeThumbHtml(
      '<symbol id="outer">OUT<symbol id="inner">IN</symbol>TAIL</symbol><use href="#missing"/>',
      "p-",
    );
    expect(out).toContain("OUT");
    expect(out).toContain("IN");
    expect(out).toContain("TAIL");
  });

  it("ignores a closing tag inside a comment or CDATA", () => {
    const out = scopeThumbHtml(
      '<svg><!-- </symbol> --><symbol id="mark"><![CDATA[</symbol>]]><path d="M5"/></symbol></svg>' +
        '<use href="#mark"/>',
      "p-",
    );
    expect(out).toContain("<!-- </symbol> -->");
    expect(out).toContain("<![CDATA[</symbol>]]>");
    expect(out).toContain('d="M5"');
    expect(out).toContain('id="p-mark"');
    expect(out).toContain('href="#p-mark"');
  });

  it("drops an unreferenced self-closing symbol and still namespaces other ids", () => {
    const out = scopeThumbHtml(
      '<input id="q"><symbol id="sprite" /><symbol id="kept"/><use href="#kept"/>',
      "p-",
    );
    expect(out).toContain('id="p-q"');
    expect(out).toContain('id="p-kept"');
    expect(out).toContain('href="#p-kept"');
    expect(out).not.toContain("sprite");
  });

  it("keeps symbols named from a kept symbol's start tag", () => {
    const out = scopeThumbHtml(
      "<svg>" +
        '<symbol id="icon" fill="url(#shade)" filter="url(#soft)"><path d="M1"/></symbol>' +
        '<symbol id="shade"><path d="S"/></symbol>' +
        '<symbol id="soft"><path d="F"/></symbol>' +
        '<symbol id="spare"><path d="DROPME"/></symbol>' +
        "</svg>" +
        '<use href="#icon"/>',
      "p-",
    );
    expect(out).toContain('id="p-icon"');
    expect(out).toContain('fill="url(#p-shade)"');
    expect(out).toContain('filter="url(#p-soft)"');
    expect(out).toContain('id="p-shade"');
    expect(out).toContain('id="p-soft"');
    expect(out).toContain('d="S"');
    expect(out).toContain('d="F"');
    expect(out).not.toContain("DROPME");
    expect(localFragmentRefs(out).every((id) => idsIn(out).has(id))).toBe(true);
  });

  it("keeps a symbol referenced with capitalized names or spaces around equals", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="logo"><path d="M1"/></symbol>' +
        '<linearGradient id="shade"><stop/></linearGradient></svg>' +
        '<use HREF = "#logo"/>' +
        '<rect fill="URL(#shade)"/>',
      "p-",
    );
    expect(out).toContain('id="p-logo"');
    expect(out).toContain('href="#p-logo"');
    expect(out).toContain("url(#p-shade)");
    expect(out).toContain('id="p-shade"');
    expect(out).toContain('d="M1"');
    expect(localFragmentRefs(out).every((id) => idsIn(out).has(id))).toBe(true);
  });

  it("keeps a symbol that paints with a gradient defined on another symbol", () => {
    const out = scopeThumbHtml(
      "<svg>" +
        '<symbol id="icon"><path fill="url(#shade)" d="M1"/></symbol>' +
        '<symbol id="paint"><linearGradient id="shade"><stop/></linearGradient></symbol>' +
        '<symbol id="spare"><path d="DROPME"/></symbol>' +
        "</svg>" +
        '<use href="#icon"/>',
      "p-",
    );
    expect(out).toContain('id="p-icon"');
    expect(out).toContain('id="p-paint"');
    expect(out).toContain('id="p-shade"');
    expect(out).toContain("url(#p-shade)");
    expect(out).toContain('href="#p-icon"');
    expect(out).not.toContain("DROPME");
    expect(localFragmentRefs(out).every((id) => idsIn(out).has(id))).toBe(true);
  });

  it("keeps a symbol when only a descendant id is referenced", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="sprite"><g id="mark"><path d="M9"/></g></symbol></svg><use href="#mark"/>',
      "p-",
    );
    expect(out).toContain('id="p-sprite"');
    expect(out).toContain('id="p-mark"');
    expect(out).toContain('href="#p-mark"');
    expect(out).toContain('d="M9"');
  });

  it("drops every symbol from a tile that never references one", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="logo"><path d="NO"/></symbol></svg><p id="caption">caption</p>',
      "p-",
    );
    expect(out).toBe('<svg></svg><p id="p-caption">caption</p>');
    expect(out).not.toContain("<use");
    expect(out).not.toContain("<symbol");
  });

  it("keeps a visible svg beside an unused sprite", () => {
    const out = scopeThumbHtml(
      '<svg><symbol id="logo"><path d="NO"/></symbol></svg>' +
        '<svg><rect id="swatch" width="4" height="4"/></svg>',
      "p-",
    );
    expect(out).not.toContain("NO");
    expect(out).not.toContain("<symbol");
    expect(out).toContain('<rect id="p-swatch" width="4" height="4"/>');
  });

  it("leaves external sprite urls on their original targets", () => {
    const out = scopeThumbHtml(
      '<use href="sprites.svg#logo"/>' +
        '<use href="/img/sprite.svg#logo"/>' +
        '<use xlink:href="https://cdn.example/s.svg#logo"/>' +
        '<rect fill="url(sprites.svg#shade)"/>' +
        '<use href="#logo"/>' +
        '<svg><symbol id="logo"><path fill="url(#shade)" d="M1"/></symbol>' +
        '<linearGradient id="shade"><stop/></linearGradient></svg>',
      "p-",
    );
    expect(out).toContain('href="sprites.svg#logo"');
    expect(out).toContain('href="/img/sprite.svg#logo"');
    expect(out).toContain('xlink:href="https://cdn.example/s.svg#logo"');
    expect(out).toContain("url(sprites.svg#shade)");
    expect(out).toContain('href="#p-logo"');
    expect(out).toContain("url(#p-shade)");
    expect(out).toContain('id="p-logo"');
    expect(out).toContain('id="p-shade"');
    expect(localFragmentRefs(out).every((id) => idsIn(out).has(id))).toBe(true);
  });

  it("does not keep a local symbol just because an external sprite url names it", () => {
    const out = scopeThumbHtml(
      '<use href="sprites.svg#logo"/>' +
        '<svg><symbol id="logo"><path d="NO"/></symbol></svg>' +
        '<rect id="box" width="1" height="1"/>',
      "p-",
    );
    expect(out).toContain('href="sprites.svg#logo"');
    expect(out).not.toContain("NO");
    expect(out).not.toContain("<symbol");
    expect(out).toContain('id="p-box"');
  });
});

describe("ComponentThumb rendering", () => {
  const modules: Record<string, StoryModule> = {
    "./a.stories.tsx": storyModule("Alpha", "Layout", {
      Primary: story("Primary", () => <div class="alpha">alpha</div>),
    }),
    "./b.stories.tsx": storyModule("Beta", "Typography", {
      Primary: story("Primary", () => <span class="beta">beta</span>),
    }),
    "./c.stories.tsx": storyModule("Gamma (throws)", "Layout", {
      Primary: story("Primary", () => {
        throw new Error("boom");
      }),
    }),
  };
  const registry = fixtureRegistry(modules);
  const entries = registry.storyEntries;

  it("renders every component inline, or names the reason it cannot", () => {
    for (const entry of entries) {
      const html = render(<ComponentThumb entry={entry} />);
      if (entry.meta.title.includes("throws")) {
        expect(html).toContain("sg-thumb-note");
        expect(html).toContain("Preview unavailable: boom");
      } else {
        expect(html).toContain("sg-thumb-inner");
        expect(html).not.toContain("sg-thumb-note");
      }
    }
  });

  it("keeps every snapshot out of the tab order and the a11y tree", () => {
    for (const entry of entries) {
      const html = render(<ComponentThumb entry={entry} />);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain("inert");
      expect(html).toContain("data-sg-preview-scope");
    }
  });

  it("carries the atom-scale viewport only where the category needs it", () => {
    for (const entry of entries) {
      const html = render(<ComponentThumb entry={entry} />);
      const isAtom = ATOM_SCALE_CATEGORIES.includes(entry.meta.category);
      expect(html.includes(`--sg-thumb-vw-n: ${THUMB_VIEWPORT_W_ATOM}`)).toBe(isAtom);
    }
  });

  it("gives two tiles that share a source id different targets, and drops a third with no use", () => {
    const sprite = (useLogo: boolean) =>
      story("Primary", () => (
        <div
          rawHtml={
            '<svg><symbol id="logo"><path d="M0 0h1v1z"/></symbol></svg>' +
            (useLogo
              ? '<svg><use href="#logo"/></svg>'
              : '<svg><rect data-sprite-swatch="" width="8" height="8"/></svg>')
          }
        />
      ));
    const entries = fixtureRegistry({
      "./sprite-a.stories.tsx": storyModule("Sprite A", "Layout", { Primary: sprite(true) }),
      "./sprite-b.stories.tsx": storyModule("Sprite B", "Layout", { Primary: sprite(true) }),
      "./sprite-c.stories.tsx": storyModule("Sprite C", "Layout", { Primary: sprite(false) }),
    }).storyEntries;
    const rendered = entries.map((entry) => ({
      entry,
      html: render(<ComponentThumb entry={entry} />),
    }));
    const [first, second, unused] = rendered;
    expect(first && second && unused).toBeTruthy();
    const prefixA = thumbIdPrefix(first!.entry.slug);
    const prefixB = thumbIdPrefix(second!.entry.slug);
    expect(prefixA).not.toBe(prefixB);
    expect(first!.html).toContain(`id="${prefixA}logo"`);
    expect(first!.html).toContain(`href="#${prefixA}logo"`);
    expect(first!.html).not.toContain(prefixB);
    expect(second!.html).toContain(`id="${prefixB}logo"`);
    expect(second!.html).toContain(`href="#${prefixB}logo"`);
    expect(second!.html).not.toContain(prefixA);
    expect(unused!.html).not.toContain("<symbol");
    expect(unused!.html).not.toContain("M0 0h1v1z");
    expect(unused!.html).toContain("data-sprite-swatch");
    for (const { html } of rendered) {
      const ids = idsIn(html);
      for (const ref of localFragmentRefs(html)) expect(ids.has(ref)).toBe(true);
    }
  });

  it("omits sprite symbols the rendered story never uses", () => {
    const bulky = "Z".repeat(4000);
    const entry = fixtureRegistry({
      "./sprite.stories.tsx": storyModule("Sprite", "Layout", {
        Primary: story("Primary", () => (
          <div
            rawHtml={
              `<svg><symbol id="unused"><path d="${bulky}"/></symbol>` +
              `<symbol id="used"><path d="M1"/></symbol></svg>` +
              `<svg><use href="#used"></use></svg>`
            }
          />
        )),
      }),
    }).storyEntries[0]!;
    const html = render(<ComponentThumb entry={entry} />);
    const prefix = thumbIdPrefix(entry.slug);
    expect(html).not.toContain(bulky);
    expect(html).toContain(`id="${prefix}used"`);
    expect(html).toContain(`href="#${prefix}used"`);
    expect(html).toContain('d="M1"');
  });

  it("emits unique ids across every tile it renders", () => {
    const ids = entries.flatMap((entry) => {
      const html = render(<ComponentThumb entry={entry} />);
      return [...html.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]);
    });
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("renders story setup in its own scope and memoizes the snapshot", () => {
    const setup = vi.fn(() => {
      const scope = getScope();
      const label = signal("scoped story");
      scope.onActivate(() => { throw new Error("SSR must not activate"); });
      return <button>{label}</button>;
    });
    const entry = fixtureRegistry({
      "./scoped.stories.tsx": storyModule("Scoped Snapshot", "Actions", {
        Primary: story("Primary", setup),
      }),
    }).storyEntries[0]!;
    expect(render(<ComponentThumb entry={entry} />)).toContain("scoped story");
    expect(render(<ComponentThumb entry={entry} />)).toContain("scoped story");
    expect(setup).toHaveBeenCalledTimes(1);
  });

  it("honors a declared opt-out without ever calling render", () => {
    const renderSpy = vi.fn(() => <div>never</div>);
    const optOutModules: Record<string, StoryModule> = {
      "./d.stories.tsx": storyModule("Delta", "Layout", {
        Primary: story("Primary", renderSpy),
      }),
    };
    const entry = fixtureRegistry(optOutModules).storyEntries[0]!;
    (THUMB_OPT_OUTS as Record<string, string>)[entry.slug] = "manually opted out";
    try {
      const html = render(<ComponentThumb entry={entry} />);
      expect(html).toContain("manually opted out");
      expect(renderSpy).not.toHaveBeenCalled();
    } finally {
      delete (THUMB_OPT_OUTS as Record<string, string>)[entry.slug];
    }
  });
});

describe("tile size", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute(ATTR_TILE_SIZE);
    localStorage.clear();
  });

  it("defaults to the compact track", () => {
    expect(DEFAULT_TILE_SIZE).toBe(TILE_SIZES[0]!.id);
    expect(readTileSize()).toBe(DEFAULT_TILE_SIZE);
  });

  it("round-trips a stored choice", () => {
    applyTileSize("large");
    expect(document.documentElement.getAttribute(ATTR_TILE_SIZE)).toBe("large");
    expect(readTileSize()).toBe("large");
  });

  it("rejects a value that is not an option", () => {
    localStorage.setItem(LS_TILE_SIZE, "enormous");
    expect(isTileSize("enormous")).toBe(false);
    expect(readTileSize()).toBe(DEFAULT_TILE_SIZE);
  });

  it("degrades to the default when storage throws", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("private mode");
    });
    expect(readTileSize()).toBe(DEFAULT_TILE_SIZE);
  });

  it("still applies the size when storage throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("private mode");
    });
    expect(() => applyTileSize("large")).not.toThrow();
    expect(document.documentElement.getAttribute(ATTR_TILE_SIZE)).toBe("large");
  });

  it("builds the restore script from the same constants", () => {
    expect(TILE_SIZE_RESTORE_SCRIPT).toContain(JSON.stringify(LS_TILE_SIZE));
    expect(TILE_SIZE_RESTORE_SCRIPT).toContain(JSON.stringify(ATTR_TILE_SIZE));
    for (const { id } of TILE_SIZES) {
      expect(TILE_SIZE_RESTORE_SCRIPT).toContain(JSON.stringify(id));
    }
    expect(TILE_SIZE_RESTORE_SCRIPT).toContain("catch");
  });
});
