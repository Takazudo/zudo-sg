// Compact collections shown by the styleguide engine (`collections.module` in
// zudo-sg.config.mjs, issue #1162). The engine knows nothing about icons:
// this host module turns the published @takazudo/zudo-icons data into the
// engine's plain item list plus one build-time renderer. It runs only during
// SSR, so neither the icon data nor this serializer reaches the browser.

import { defineCollection, type CollectionItem } from "@takazudo/zudo-sg/collections";
import { design, subjects } from "@takazudo/zudo-icons/metadata";
import type { Family, Leaf, VectorNode } from "@takazudo/zudo-icons/validate";
import chisel from "@takazudo/zudo-icons/styles/chisel/registry";
import copper from "@takazudo/zudo-icons/styles/copper/registry";
import duotone from "@takazudo/zudo-icons/styles/duotone/registry";
import fineLine from "@takazudo/zudo-icons/styles/fine-line/registry";
import folded from "@takazudo/zudo-icons/styles/folded/registry";
import pixel from "@takazudo/zudo-icons/styles/pixel/registry";
import prism from "@takazudo/zudo-icons/styles/prism/registry";
import reverse from "@takazudo/zudo-icons/styles/reverse/registry";
import rounded from "@takazudo/zudo-icons/styles/rounded/registry";
import solid from "@takazudo/zudo-icons/styles/solid/registry";

const registries: Record<Family, Readonly<Record<string, Leaf>>> = {
  "fine-line": fineLine,
  rounded,
  chisel,
  solid,
  duotone,
  folded,
  pixel,
  reverse,
  copper,
  prism,
};

interface IconItem extends CollectionItem {
  prismSlot: number;
}

const escapeAttr = (value: string | number) =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * Paint roles from the package contract: `ink` is always currentColor;
 * `spot`/`hue` are currentColor too, except on the Copper and Prism families,
 * which carry the published light/dark pair. Tinted paints are tagged so the
 * forced-colors rule in global.css can return them to the system color.
 */
function paint(role: string, family: Family, prismSlot: number): { value: string; tint: string | null } {
  if (role === "none") return { value: "none", tint: null };
  if (role === "ink") return { value: "currentColor", tint: null };
  const pair = family === "copper" ? design.copper : family === "prism" ? design.prism[prismSlot] : undefined;
  return pair ? { value: "currentColor", tint: `light-dark(${pair.light}, ${pair.dark})` } : { value: "currentColor", tint: null };
}

function pathData(commands: Extract<VectorNode, { kind: "path" }>["d"]): string {
  return commands.map(([op, ...args]) => `${op}${args.join(" ")}`).join("");
}

function attrs(record: Record<string, string | number | undefined>): string {
  return Object.entries(record)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${escapeAttr(value!)}"`)
    .join("");
}

function serializeNode(node: VectorNode, family: Family, prismSlot: number): string {
  const opacity = node.opacity === undefined || node.opacity === 1 ? undefined : node.opacity;
  if (node.kind === "g") {
    const transform = node.transform?.map(([fn, ...args]) => `${fn}(${args.join(" ")})`).join(" ");
    return `<g${attrs({ transform, opacity })}>${node.children.map((child) => serializeNode(child, family, prismSlot)).join("")}</g>`;
  }
  const fill = paint(node.fill, family, prismSlot);
  const stroke = "stroke" in node ? paint(node.stroke, family, prismSlot) : null;
  const styles = [fill.tint ? `fill:${fill.tint}` : "", stroke?.tint ? `stroke:${stroke.tint}` : ""].filter(Boolean).join(";");
  const common = {
    fill: fill.value,
    stroke: stroke?.value,
    "stroke-width": "stroke-width" in node ? node["stroke-width"] : undefined,
    "stroke-linecap": "stroke-linecap" in node ? node["stroke-linecap"] : undefined,
    "stroke-linejoin": "stroke-linejoin" in node ? node["stroke-linejoin"] : undefined,
    "fill-rule": "fill-rule" in node ? node["fill-rule"] : undefined,
    opacity,
    style: styles || undefined,
    "data-zi-tint-fill": fill.tint ? "" : undefined,
    "data-zi-tint-stroke": stroke?.tint ? "" : undefined,
  };
  switch (node.kind) {
    case "path":
      return `<path${attrs({ d: pathData(node.d), ...common })}/>`;
    case "circle":
      return `<circle${attrs({ cx: node.cx, cy: node.cy, r: node.r, ...common })}/>`;
    case "rect":
      return `<rect${attrs({ x: node.x, y: node.y, width: node.width, height: node.height, rx: node.rx || undefined, ...common })}/>`;
  }
}

/** Decorative SVG markup for one leaf; the engine supplies the accessible name. */
export function renderLeaf(leaf: Leaf, prismSlot: number): string {
  const body = leaf.nodes.map((node) => serializeNode(node, leaf.family, prismSlot)).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${leaf.viewBox.join(" ")}" aria-hidden="true" focusable="false">${body}</svg>`;
}

const items: IconItem[] = subjects.map((subject) => ({
  id: subject.id,
  label: subject.label.en,
  altLabels: [{ lang: "ja", text: subject.label.ja }],
  keywords: [...subject.aliases.en, ...subject.aliases.ja],
  group: subject.category,
  description: subject.near.length > 0 ? `Related: ${subject.near.join(", ")}` : undefined,
  prismSlot: subject.prismSlot,
}));

const families = Object.entries(design.families) as Array<[Family, string]>;

export const zudoIconsCollection = defineCollection<IconItem>({
  slug: "zudo-icons",
  title: "Zudo Icons",
  description:
    "240 bilingual semantic icons from @takazudo/zudo-icons, drawn in ten families on a 24px grid. Pick a family, search in English or Japanese, then select an icon to inspect its sizes and copy its ID or import.",
  items,
  variants: families.map(([id, label]) => ({ id, label })),
  defaultVariant: "rounded",
  gridSizes: [20, 24, 32],
  defaultGridSize: 24,
  inspectSizes: [16, 20, 24, 32, 48, 64],
  snippets: [
    { label: "Icon module", template: 'import icon from "@takazudo/zudo-icons/styles/{variant}/icons/{id}";' },
    {
      label: "Family registry",
      template: 'import registry from "@takazudo/zudo-icons/styles/{variant}/registry";\nconst icon = registry["{id}"];',
    },
    {
      label: "Build-time resolve",
      template:
        'import { resolve } from "@takazudo/zudo-icons/build";\nconst [icon] = await resolve({ enabled: true, family: "{variant}", ids: ["{id}"] });',
    },
    { label: "SVG asset", template: 'import.meta.resolve("@takazudo/zudo-icons/styles/{variant}/icons/{id}.svg")' },
    { label: "zudo-doc categoryIcons", template: 'categoryIcons: { style: "{variant}", bySlug: { "my-category": "{id}" } }' },
  ],
  render(item, { variant }) {
    const leaf = variant ? registries[variant as Family]?.[item.id] : undefined;
    return leaf ? { html: renderLeaf(leaf, item.prismSlot) } : null;
  },
});

export const collections = [zudoIconsCollection];
