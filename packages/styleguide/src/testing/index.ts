// Shared by the routes, browser UI and runner. Keep this entry free of Node and Playwright.
import type { Catalog } from "../registry/catalog.js";

export interface ComponentCase {
  caseId: string;
  slug: string;
  variant: string;
  title: string;
}

export type TestingOption = boolean | { externalBuildId: string };

export interface TestCatalog {
  externalBuildId?: string;
  cases: ComponentCase[];
  digest: string;
  buildId: string;
}

export function caseTag(id: string): string {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error("Invalid component caseId");
  return `@sg:${id}:`;
}

export function parseCases(input: unknown): ComponentCase[] {
  if (!Array.isArray(input) || !input.length) throw new Error("Expected a nonempty component-tests.json array");
  const seen = new Set<string>();
  return input.map((row) => {
    if (!row || Object.keys(row).sort().join(",") !== "caseId,slug,title,variant" ||
        !Object.values(row).every(v => typeof v === "string" && v.trim() && !/\p{Cc}/u.test(v))) {
      throw new Error("Expected only caseId, slug, variant and title strings");
    }
    const { caseId, slug, variant, title } = row;
    caseTag(caseId);
    if (title.includes("@sg:")) throw new Error("Reserved component tag in title");
    if (seen.has(caseId)) throw new Error(`Duplicate component case: ${caseId}`);
    seen.add(caseId);
    return { caseId, slug, variant, title };
  });
}

export function validateCases(cases: ComponentCase[], catalog: Pick<Catalog, "getStoryBySlug">): void {
  for (const { caseId, slug, variant } of cases) {
    const entry = catalog.getStoryBySlug(slug);
    if (!entry || entry.variants.filter(v => v.exportName === variant).length !== 1) {
      throw new Error(`Unknown or ambiguous Story for ${caseId}: ${slug}.${variant}`);
    }
  }
}

export function checkDiscovery(cases: ComponentCase[], tags: string[][]): void {
  const missing = new Set(cases.map(c => caseTag(c.caseId)));
  for (const row of tags) {
    const ids = row.filter(tag => tag.startsWith("@sg:"));
    if (ids.length !== 1 || !missing.delete(ids[0]!)) {
      throw new Error(`Unexpected or duplicate component test: ${row.join(" ")}`);
    }
  }
  if (missing.size) throw new Error(`Missing component tests: ${[...missing].join(", ")}`);
}

const outcomes = ["Passed", "Failed", "Flaky", "Skipped"] as const;
export type Outcome = typeof outcomes[number];
export type TestResults = "Invalid" | "Stale" | Map<string, Outcome>;

export function isBuildId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/.test(value);
}

export function readResults(text: string, catalog: TestCatalog): TestResults {
  try {
    const data = JSON.parse(text);
    if (Object.keys(data).sort().join(",") !== "buildId,complete,digest,results,selected,version" ||
        data.version !== 1 || data.complete !== true ||
        !isBuildId(data.buildId) ||
        typeof data.digest !== "string" || !/^[\da-f]{64}$/.test(data.digest) ||
        !Array.isArray(data.results) || !data.results.length || data.results.length !== data.selected) return "Invalid";
    const results = new Map<string, Outcome>();
    for (const result of data.results) {
      if (Object.keys(result).sort().join(",") !== "caseId,status" ||
          typeof result.caseId !== "string" || results.has(result.caseId) || !outcomes.includes(result.status)) return "Invalid";
      caseTag(result.caseId);
      results.set(result.caseId, result.status);
    }
    if (catalog.digest !== data.digest || catalog.buildId !== data.buildId) return "Stale";
    const known = new Set(catalog.cases.map(c => c.caseId));
    for (const id of results.keys()) if (!known.has(id)) return "Invalid";
    return results;
  } catch {
    return "Invalid";
  }
}
