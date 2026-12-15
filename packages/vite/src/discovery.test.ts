// @vitest-environment node
import { mkdtempSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { discoverStories } from "./discovery.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "sg-stories-"));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const stories = "**/*.stories.tsx";
const code = `
  import { Button } from "@/browser-only";
  throw Error("must never execute");
  export default defineStory({
    title: "Forms/CallToAction",
    description: "A button",
    component: Button,
    wrapper: ({ children }) => <Provider>{children}</Provider>,
    controls: {
      label: { type: "text", label: "Caption" },
      disabled: { type: "boolean" },
      size: { type: "select", options: ["sm", "lg"] as const },
      count: { type: "number", min: -2, step: 1, ui: "input" },
      tone: { type: "color" },
    }
  });
  export const Primary = {
    name: "Contact",
    props: { label: "</script>", disabled: false, size: "sm", count: -1, tone: "#fff", items: [null, { ok: true }] },
    render: props => <Button {...props} onClick={() => alert("ok")} />,
  } satisfies StoryVariant<typeof Button>;
  export const Alternate = {
    props: { label: "Submit", disabled: true, size: "lg", count: 0, tone: "#000" },
  } as const;
`;

function write(source: string, file = "button.stories.tsx") {
  writeFileSync(join(root, file), source);
}

it("discovers controls and keyed source without loading browser-only code", () => {
  write(code);
  const outputs = discoverStories({ root, stories });
  expect(outputs.descriptors).toMatchObject([
    {
      title: "CallToAction",
      category: "Forms",
      id: "call-to-action",
      slug: "call-to-action",
      description: "A button",
      sourcePath: "button.stories.tsx",
      thumbnail: { kind: "placeholder" },
      variants: [
        {
          exportName: "Primary",
          name: "Contact",
          controls: [
            { type: "text", prop: "label", defaultValue: "</script>", label: "Caption" },
            { type: "boolean", prop: "disabled", defaultValue: false },
            { type: "select", prop: "size", defaultValue: "sm", options: ["sm", "lg"] },
            { type: "number", prop: "count", defaultValue: -1, min: -2, step: 1, ui: "input" },
            { type: "color", prop: "tone", defaultValue: "#fff" },
          ],
        },
        { exportName: "Alternate", name: "Alternate" },
      ],
    },
  ]);
  expect(outputs.descriptors[0]!.variants[1]!.controls![1]!.defaultValue).toBe(true);
  for (const row of outputs.manifest) {
    const key = JSON.stringify(["call-to-action", row.variant]);
    expect(row.source).toEqual({ key, code });
    expect(row.loader).toEqual({ key, module: "./button.stories.tsx", exportName: row.variant });
    expect(row.capture.key).toBe(key);
  }
  expect(JSON.parse(JSON.stringify(outputs))).toEqual(outputs);
});

it("preserves authored variants and explicit identities for capture across additions, moves and removals", () => {
  const options = { root, stories, capture: { width: 640, height: 420 } };
  expect(discoverStories(options).manifest).toEqual([]);
  write(code);
  write(
    `export default defineStory({ title: "Action", id: "special", slug: "cta", component: A });
    export const First = { props: {} };`,
    "a.stories.tsx",
  );
  const catalog = discoverStories(options);
  expect(catalog.descriptors.map((d) => d.id)).toEqual(["special", "call-to-action"]);
  expect(catalog.descriptors[1]!.thumbnail).toEqual({
    kind: "image",
    width: 640,
    height: 420,
    src: "/frame/captures/call-to-action/Primary.png",
  });
  renameSync(join(root, "button.stories.tsx"), join(root, "x.stories.tsx"));
  rmSync(join(root, "a.stories.tsx"));
  const moved = discoverStories(options);
  expect(moved.manifest).toHaveLength(2);
  expect(moved.manifest[0]!.capture).toMatchObject({
    fixture: { module: "./x.stories.tsx", exportName: "Primary" },
    key: catalog.manifest[1]!.loader.key,
  });
});

it.each([
  ['label: "</script>"', "label: window.name", /inline JSON/],
  ['label: "</script>"', "label: () => null", /inline JSON/],
  ['label: "</script>"', "label: 123", /props.label/],
  ['size: "sm"', 'size: "xl"', /props.size/],
  ["disabled: false", "...args", /explicit keys/],
  ["ok: true", 'constructor: "unsafe"', /serializable/],
  ["ok: true", "ok: Infinity", /inline JSON/],
  ["ok: true", "ok: true, ok: false", /Duplicate/],
  ["Forms/CallToAction", "Tokens", /reserved/],
  ["component: Button,", "", /component field/],
  ["props:", "badProps:", /variant props/],
  ["component: Button,", "component: ,", /button.stories.tsx:[0-9]+:[0-9]+/],
] as const)("rejects unsafe or ambiguous metadata %s → %s", (from, to, error) => {
  write(code.replace(from, to));
  expect(() => discoverStories({ root, stories })).toThrow(error);
});

it("rejects duplicate catalog identities", () => {
  write(code);
  write(code, "second.stories.tsx");
  expect(() => discoverStories({ root, stories })).toThrow(/duplicate id/);
});

it("refuses paths outside the configured root and symlinked modules", () => {
  expect(() => discoverStories({ root, stories: "../*.tsx" })).toThrow(/relative/);
  write(code, "private.tsx");
  symlinkSync(join(root, "private.tsx"), join(root, "linked.stories.tsx"));
  expect(() => discoverStories({ root, stories })).toThrow(/symlink/);
});
