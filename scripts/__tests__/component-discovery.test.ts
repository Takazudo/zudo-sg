// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, onTestFinished } from "vitest";
import { preflight } from "../lib/component-discovery.mjs";

function fixture() {
  const dir = mkdtempSync(join(tmpdir(), "component-discovery-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const report = (name: string) => join(dir, "component-report", name + ".json");
  mkdirSync(join(dir, "component-report"));
  const previous = JSON.stringify({ complete: true, selected: 1, results: [{ caseId: "required", status: "Passed" }] });
  const names = ["results", "engine-host", "react-descriptor-host"];
  for (const name of names) {
    const suite = name === "results" ? dir : join(dir, "component-hosts", name);
    mkdirSync(suite, { recursive: true });
    const row = { caseId: name === "results" ? "required" : name, title: name, slug: name, variant: "Default" };
    writeFileSync(join(suite, "component-tests.json"), JSON.stringify([row]));
    writeFileSync(report(name), previous);
  }
  writeFileSync(report("other"), "unrelated");
  return { dir, report, names, previous };
}

it.each([
  { args: [], removed: ["results", "engine-host", "react-descriptor-host"] },
  { args: ["--grep", "@sg:required:"], removed: ["results"] },
  { args: ["--grep", "@sg:engine-host:"], removed: ["engine-host"] },
  { args: ["--list"], removed: [] },
])("invalidates only the selected reports before a missing implementation ($args)", ({ args, removed }) => {
  const { dir, report, names, previous } = fixture();
  expect(() => preflight(dir, args, () => [])).toThrow(/Missing component tests: @sg:required:/);
  for (const name of names) {
    if (removed.includes(name)) expect(existsSync(report(name))).toBe(false);
    else expect(readFileSync(report(name), "utf8")).toBe(previous);
  }
  expect(readFileSync(report("other"), "utf8")).toBe("unrelated");
});

it("retains reports for an unknown selector and invalidates all on a failed full listing subprocess", () => {
  const { dir, report, names, previous } = fixture();
  const fail = () => { throw new Error("cannot list"); };
  expect(() => preflight(dir, ["--grep", "@sg:no:"], fail)).toThrow(/registered-case-id/);
  for (const name of names) expect(readFileSync(report(name), "utf8")).toBe(previous);
  expect(() => preflight(dir, [], fail)).toThrow(/cannot list/);
  for (const name of names) expect(existsSync(report(name))).toBe(false);
});
