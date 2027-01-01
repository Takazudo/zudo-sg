// @vitest-environment node
import { randomUUID } from "node:crypto";
import { checkFrameBuild } from "../frame-build.js";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import type { FullConfig, FullResult, Suite, TestCase, TestResult } from "@playwright/test/reporter";
import { expect, it, onTestFinished } from "vitest";
import { resolveRoutesPluginOptions } from "../../plugins/routes.js";
import { readResults } from "../index.js";
import ComponentReporter from "../reporter.js";

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "sg-reports-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const cases = ["one", "two"].map(caseId => ({ slug: "x", variant: "Basic", caseId, title: caseId }));
  writeFileSync(join(dir, "component-tests.json"), JSON.stringify(cases));
  writeFileSync(join(dir, "registry.ts"), "");
  const options = { registryModule: "./registry.ts", testing: true };
  const catalog = resolveRoutesPluginOptions(dir, options).testing!;
  const { digest, buildId } = catalog;
  const data = { version: 1, digest, buildId, selected: 1, complete: true, results: [{ caseId: "one", status: "Passed" }] };
  return { dir, options, catalog, data };
}

it("rejects external legacy and distinguishes identical rebuilds and changed cases", () => {
  const { dir, options, catalog, data } = fixture();
  expect(() => resolveRoutesPluginOptions(dir, { ...options, externalPreview: { url: "/frame" } })).toThrow(/external-v1/);
  const next = resolveRoutesPluginOptions(dir, options).testing!;
  expect(readResults(JSON.stringify(data), next)).toBe("Stale");
  expect(readResults(JSON.stringify({ ...data, digest: "a".repeat(64) }), catalog)).toBe("Stale");
});

it("keeps unselected cases absent and rejects malformed, truncated and inconsistent results", () => {
  const { catalog, data } = fixture();
  const load = (changes: object) => readResults(JSON.stringify({ ...data, ...changes }), catalog);
  expect(load({})).toEqual(new Map([["one", "Passed"]]));
  expect(readResults("{", catalog)).toBe("Invalid");
  for (const changes of [
    { version: 2 }, { complete: false }, { selected: 2 }, { results: [] }, { buildId: null },
    { results: [{ caseId: "unknown", status: "Passed" }] }, { results: [{ caseId: "one", status: "pass" }] },
    { selected: 2, results: [...data.results, ...data.results] }, { log: "private" },
  ]) expect(load(changes)).toBe("Invalid");
});

it.each(["passed", "failed", "flaky", "skipped", "interrupted", "mixed", "missing"])("reports %s without exposing logs", async scenario => {
  const { dir, catalog, data } = fixture();
  const outputFile = join(dir, "results.json");
  const reporter = new ComponentReporter({ outputFile });
  const annotation = { type: "sg-build", description: JSON.stringify({ digest: data.digest, buildId: data.buildId }) };
  const attempt = { status: scenario === "flaky" ? "passed" : scenario, annotations: [annotation], stdout: ["private"] } as TestResult;
  const test = { tags: ["@sg:one:"], expectedStatus: "passed", outcome: () => scenario,
    results: scenario === "missing" ? [] : [attempt] } as unknown as TestCase;
  reporter.onBegin({} as FullConfig, { allTests: () => [test] } as Suite);
  if (scenario === "mixed") reporter.onTestEnd(test, { ...attempt, annotations: [{ ...annotation, description: "{}" }] });
  reporter.onTestEnd(test, attempt);
  await reporter.onEnd({ status: scenario === "interrupted" ? "interrupted" : "failed" } as FullResult);
  const text = readFileSync(outputFile, "utf8");
  expect(text).not.toContain("private");
  if (["interrupted", "mixed", "missing"].includes(scenario)) expect(readResults(text, catalog)).toBe("Invalid");
  else expect(readResults(text, catalog)).toEqual(new Map([["one", scenario[0]!.toUpperCase() + scenario.slice(1)]]));
});

it("requires an independent external-v1 artifact identity even for a matching descriptor", () => {
  const { dir, options, catalog } = fixture();
  const externalPreview = { url: "/frame", runtime: "external-v1" };
  const resolve = (testing: unknown) => resolveRoutesPluginOptions(dir, { ...options, externalPreview, testing });
  for (const testing of [true, {}, { externalBuildId: "old" }]) {
    expect(() => resolve(testing)).toThrow(/externalBuildId/);
  }
  const testing = { externalBuildId: catalog.buildId };
  expect(() => resolveRoutesPluginOptions(dir, { ...options, testing })).toThrow(/native/);
  const site = resolve(testing).testing!;
  expect(site.externalBuildId).toBe(catalog.buildId);
  expect(site.buildId).not.toBe(catalog.buildId);
});

it.each(["native", "external-v1"] as const)("rejects old, mixed and unidentified %s documents and bundles", runtime => {
  const buildId = randomUUID();
  const externalBuildId = randomUUID();
  const current = runtime === "native" ? buildId : externalBuildId;
  const old = runtime === "native" ? externalBuildId : buildId;
  const check = (previewBuild?: string, runtimeBuild?: string) =>
    checkFrameBuild(runtime, buildId, externalBuildId, { previewBuild, runtimeBuild });
  check(current, current);
  expect(() => check()).toThrow(/identity/);
  expect(() => check(old, old)).toThrow(/identity/);
  expect(() => check(current, old)).toThrow(/identity/);
  expect(() => check(old, current)).toThrow(/identity/);
  expect(() => check(current)).toThrow(/identity/);
  expect(() => check(undefined, current)).toThrow(/identity/);
  if (runtime === "external-v1") {
    expect(() => checkFrameBuild(runtime, buildId, null, {})).toThrow(/identity/);
  }
});
