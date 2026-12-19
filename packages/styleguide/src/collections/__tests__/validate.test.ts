import { describe, expect, it } from "vitest";
import { DEFAULT_GRID_SIZES, DEFAULT_INSPECT_SIZES, validateCollections } from "../validate.js";

const base = () => ({
  slug: "icons",
  title: "Icons",
  items: [
    { id: "a", label: "A" },
    { id: "b", label: "B", group: "g", keywords: ["x"], altLabels: [{ lang: "ja", text: "ビー" }] },
  ],
  render: () => ({ html: "<svg></svg>" }),
});

describe("validateCollections", () => {
  it("returns [] when no module is configured and fills defaults", () => {
    expect(validateCollections(undefined)).toEqual([]);
    const [resolved] = validateCollections([base()]);
    expect(resolved).toMatchObject({
      slug: "icons",
      description: null,
      variants: [],
      defaultVariant: null,
      gridSizes: [...DEFAULT_GRID_SIZES],
      defaultGridSize: 24,
      inspectSizes: [...DEFAULT_INSPECT_SIZES],
      snippets: [],
      previewCount: 12,
    });
    expect(resolved!.render(resolved!.items[0]!, { variant: null })).toEqual({ html: "<svg></svg>" });
  });

  it("defaults the variant to the first one and accepts an explicit default", () => {
    const variants = [
      { id: "line", label: "Line" },
      { id: "solid", label: "Solid" },
    ];
    expect(validateCollections([{ ...base(), variants }])[0]!.defaultVariant).toBe("line");
    expect(validateCollections([{ ...base(), variants, defaultVariant: "solid" }])[0]!.defaultVariant).toBe("solid");
  });

  it.each([
    ["a non-array export", { not: "array" }, /must export `collections`/],
    ["a bad slug", [{ ...base(), slug: "Icons!" }], /slug "Icons!" must be lowercase kebab-case/],
    ["no render", [{ ...base(), render: undefined }], /render must be a function/],
    ["no items", [{ ...base(), items: [] }], /items must be a non-empty array/],
    ["a repeated item id", [{ ...base(), items: [{ id: "a", label: "A" }, { id: "a", label: "A2" }] }], /item id "a" is repeated/],
    ["item ids sharing an anchor", [{ ...base(), items: [{ id: "a.b", label: "A" }, { id: "a_b", label: "B" }] }], /"a\.b" and "a_b" share the anchor #item-a_b/],
    ["an item without label", [{ ...base(), items: [{ id: "a" }] }], /items\[0\]\.label must be a non-empty string/],
    ["a bad alt label", [{ ...base(), items: [{ id: "a", label: "A", altLabels: [{ lang: "ja" }] }] }], /altLabels\[0\]\.text/],
    ["repeated variants", [{ ...base(), variants: [{ id: "x", label: "X" }, { id: "x", label: "Y" }] }], /repeats the id "x"/],
    ["an unknown default variant", [{ ...base(), variants: [{ id: "x", label: "X" }], defaultVariant: "y" }], /defaultVariant "y"/],
    ["an unknown default grid size", [{ ...base(), gridSizes: [16, 24], defaultGridSize: 20 }], /defaultGridSize 20/],
    ["a fractional size", [{ ...base(), inspectSizes: [16.5] }], /integer CSS pixel sizes/],
    ["a repeated slug", [base(), base()], /slug "icons" is used by more than one collection/],
    ["a snippet without template", [{ ...base(), snippets: [{ label: "Import" }] }], /snippets\[0\]\.template/],
  ])("rejects %s", (_name, value, message) => {
    expect(() => validateCollections(value)).toThrow(message);
  });

  it("sorts and keeps custom sizes", () => {
    const [resolved] = validateCollections([{ ...base(), gridSizes: [32, 16], inspectSizes: [48, 12] }]);
    expect(resolved!.gridSizes).toEqual([16, 32]);
    expect(resolved!.defaultGridSize).toBe(16);
    expect(resolved!.inspectSizes).toEqual([12, 48]);
  });
});
