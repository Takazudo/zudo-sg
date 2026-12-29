import { describe, expect, it } from "vitest";
import type { HostTokensSpec } from "../../../token-spec.js";
import { buildUiTokenManifest, renderUiTokenManifestFile } from "../ui-token-manifest.js";

const provenance = { tokensCssPath: "./styles/layout.css", colorsCssPath: "styles/theme.css" };
const tokensCss = `:root {
  --color-fg: light-dark(#202020, #eee);
  --spacing-gap: .5rem;
  --spacing-body: 1em;
}
:root[data-density="compact"] { --spacing-gap: .25rem; }
:root { --spacing-gap: .5rem; }
`;
const colorsCss = `@layer base {
  @media (width > 20em) {
    @supports (display: grid) {
      .sample { --spacing-gap: var(--spacing-body,  1em) !important; }
    }
  }
}
.panel { & .item { --local: 2rem; } }
`;
const spec: HostTokensSpec = {
  spacing: [
    { id: "ui", label: "UI", tokens: [{ cssVar: "--spacing-gap" }, { cssVar: "--local" }] },
    { id: "prose", label: "Prose", tokens: [{ cssVar: "--spacing-body", readonly: true }] },
  ],
  color: [{ id: "surface", label: "Surface", tokens: [{ cssVar: "--color-fg" }] }],
};
const input = { spec, tokensCss, colorsCss, provenance, mode: "scoped" as const };

describe("scoped declarations", () => {
  it("keeps strict checks before filtering unless scoped is explicitly selected", () => {
    for (const mode of [undefined, "strict"] as const) {
      expect(() => buildUiTokenManifest({ ...input, mode, spec: {} })).toThrow(/declared twice/);
    }
    expect(() => buildUiTokenManifest({ ...input, mode: "last" as never })).toThrow(/tokens.mode/);
    const result = buildUiTokenManifest({ ...input, spec: {}, colorsCss: ":root { --spacing-gap: 1px }" });
    expect(result.variants).toEqual([]);
    expect(renderUiTokenManifestFile(result, provenance)).not.toContain("--spacing-gap");
  });

  it("retains conditions, aliases, first source, order and only literal root defaults", () => {
    const result = buildUiTokenManifest(input);
    expect(result.variants?.map(row => row.order)).toEqual([0, 1, 2, 3, 5, 6]);
    expect(result.variants?.[1]).toMatchObject({
      selector: ":root", group: "ui", value: ".5rem", readonly: true,
      source: { file: "styles/layout.css", line: 3, column: 3 },
    });
    expect(result.variants?.[3]?.selector).toBe(':root[data-density="compact"]');
    expect(result.variants?.[4]).toMatchObject({
      atRules: ["@layer base", "@media (width > 20em)", "@supports (display: grid)"],
      selector: ".sample", layer: "base", value: "var(--spacing-body,  1em)", important: true,
      source: { file: "styles/theme.css", line: 4, column: 17 },
    });
    expect(result.variants?.[5]).toMatchObject({ parentSelectors: [".panel"], selector: "& .item", readonly: true });
    expect(result.colorTokens[0]?.default).toBe("light-dark(#202020, #eee)");
    expect(result.spacingTokens.map(t => [t.group, t.default, t.readonly])).toEqual([
      ["ui", ".5rem", true], ["prose", "1em", true],
    ]);
    const source = renderUiTokenManifestFile(result, provenance);
    expect(source).toContain("UI_TOKEN_VARIANTS");
    expect(source).toEqual(renderUiTokenManifestFile(buildUiTokenManifest(input), provenance));
  });

  it("distinguishes anonymous layers and never invents a layered root default", () => {
    const result = buildUiTokenManifest({
      ...input, tokensCss: "@layer { :root { --color-fg: red } } @layer { :root { --color-fg: blue } }",
      colorsCss: "", spec: { color: spec.color },
    });
    expect(result.variants?.map(v => v.value)).toEqual(["red", "blue"]);
    expect(result.colorTokens).toEqual([]);
  });

  it("reports both relative locations for same-place value and priority conflicts", () => {
    for (const value of ["3rem", ".5rem !important"]) {
      expect(() => buildUiTokenManifest({ ...input, colorsCss: `:root { --spacing-gap: ${value}; }` }))
        .toThrow(/--spacing-gap.*layout.css:3:3.*theme.css:1:9/);
    }
    for (const path of ["/private/a.css", "C:\\private\\b.css", "../parent.css"]) {
      expect(() => buildUiTokenManifest({ ...input, provenance: { ...provenance, tokensCssPath: path } }))
        .toThrow(/project-relative/);
    }
  });
});

it("enforces readonly on directly serialized multi-scope palette and token rows", () => {
  const result = buildUiTokenManifest({
    ...input,
    spec: { palette: [{ id: "ink", label: "Ink", tokens: [{ cssVar: "--color-fg" }] }], spacing: spec.spacing },
    colorsCss: colorsCss + ".alternate { --color-fg: pink; }",
  });
  for (const row of [...result.paletteColors, ...result.spacingTokens, ...result.variants!]) {
    if (row.cssVar !== "--spacing-body") delete (row as { readonly?: boolean }).readonly;
  }
  const text = renderUiTokenManifestFile(result, provenance);
  expect(text).toContain('"value":"light-dark(#202020, #eee)","readonly":true');
  expect(text).toMatch(/cssVar: "--spacing-gap",[^}]*readonly: true/);
  expect(text).not.toContain('"readonly":false');
});

it("matches nested and dotted layers across files while retaining the first rule path", () => {
  const options = {
    ...input, spec: { color: spec.color },
    tokensCss: "@layer ui { @layer ink { @media screen { :root { --color-fg: red } } } }",
    colorsCss: "@media screen { @layer ui.ink { :root { --color-fg: red } } }",
  };
  const rows = buildUiTokenManifest(options).variants;
  expect(rows).toHaveLength(1);
  expect(rows?.[0]).toMatchObject({
    layer: "ui.ink", atRules: ["@layer ui", "@layer ink", "@media screen"],
    source: { file: "styles/layout.css" },
  });
  const different = options.colorsCss.replace("red", "blue");
  expect(() => buildUiTokenManifest({ ...options, colorsCss: different }))
    .toThrow(/--color-fg.*layout.css:.*theme.css:/);
  for (const css of [different.replace("ui.ink", "other.ink"), different.replace("screen", "print")]) {
    expect(buildUiTokenManifest({ ...options, colorsCss: css }).variants).toHaveLength(2);
  }
});

it("serializes scoped metadata without groups and keeps the stricter host and variant flags", () => {
  const result = buildUiTokenManifest(input);
  const text = renderUiTokenManifestFile({
    ...result, groups: undefined,
    spacingTokens: result.spacingTokens.map(row => ({ ...row, readonly: row.cssVar === "--spacing-body" })),
    variants: result.variants!.map(row => ({ ...row, readonly: false })),
  }, provenance);
  expect(text).not.toContain("UI_TOKEN_GROUPS");
  expect(text).toContain("UI_TOKEN_VARIANTS");
  expect(text).toMatch(/cssVar: "--spacing-gap",[^}]*readonly: true/);
  expect(text).toMatch(/cssVar: "--spacing-body",[^}]*readonly: true/);
  const rows = JSON.parse(text.split("TokenVariant[] = ")[1]!.split(";\n")[0]!);
  expect(rows).toEqual(result.variants);
});
