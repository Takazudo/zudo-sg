import { expect, it } from "vitest";
import { createCatalog } from "../../registry/catalog.js";
import { checkDiscovery, parseCases, validateCases } from "../index.js";

const row = { caseId: "input-required", slug: "custom", variant: "Export", title: "Required" };
const catalog = createCatalog([{
  source: "descriptor", id: "unrelated", slug: "custom", category: "Forms", title: "Form", description: "",
  variants: [{ name: "Export", exportName: "Other" }, { name: "Display", exportName: "Export" }],
}]);

it("uses final slugs and export names, including descriptor variants with different labels", () => {
  validateCases([row], catalog);
  expect(() => validateCases([{ ...row, slug: "unrelated" }], catalog)).toThrow(/Unknown/);
  expect(() => validateCases([{ ...row, variant: "Display" }], catalog)).toThrow(/Unknown/);
});

it("rejects unsafe IDs, extra fields and duplicate metadata", () => {
  for (const input of [[], [row, row], [{ ...row, file: "/local" }], [{ ...row, caseId: "x.*" }]]) {
    expect(() => parseCases(input)).toThrow();
  }
});

it("requires exactly one implementation per case even when IDs share a prefix", () => {
  const tags = [["@sg:input-required:"], ["@sg:input-required-email:"]];
  const cases = [row, { ...row, caseId: "input-required-email" }];
  checkDiscovery(cases, tags);
  for (const input of [[], tags.slice(1), [...tags, ...tags], [...tags, ["@sg:other:"]]]) {
    expect(() => checkDiscovery(cases, input)).toThrow();
  }
});
