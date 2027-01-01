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
  const caseId = (name: string) => name === "results" ? "required" : name;
  const previous = (name: string) => JSON.stringify({
    complete: true, selected: 1, results: [{ caseId: caseId(name), status: "Passed" }],
  });
  const suiteDir = (name: string) => name === "results" ? dir : join(dir, "component-hosts", name);
  const manifest = (name: string) => join(suiteDir(name), "component-tests.json");
  const names = ["results", "engine-host", "react-descriptor-host"];
  for (const name of names) {
    mkdirSync(suiteDir(name), { recursive: true });
    const row = { caseId: caseId(name), title: name, slug: name, variant: "Default" };
    writeFileSync(manifest(name), JSON.stringify([row]));
    writeFileSync(report(name), previous(name));
  }
  writeFileSync(report("other"), "unrelated");
  function expectRemoved(removed: string[]) {
    for (const name of names) {
      if (removed.includes(name)) expect(existsSync(report(name))).toBe(false);
      else expect(readFileSync(report(name), "utf8")).toBe(previous(name));
    }
    expect(readFileSync(report("other"), "utf8")).toBe("unrelated");
  }
  return { dir, manifest, expectRemoved };
}

it.each([
  { args: [], removed: ["results", "engine-host", "react-descriptor-host"] },
  { args: ["--grep", "@sg:required:"], removed: ["results"] },
  { args: ["--grep", "@sg:engine-host:"], removed: ["engine-host"] },
  { args: ["--list"], removed: [] },
])("invalidates only the selected reports before a missing implementation ($args)", ({ args, removed }) => {
  const { dir, expectRemoved } = fixture();
  expect(() => preflight(dir, args, () => [])).toThrow(/Missing component tests: @sg:required:/);
  expectRemoved(removed);
});

it("retains reports for an unknown selector and invalidates all on a failed full listing subprocess", () => {
  const { dir, expectRemoved } = fixture();
  const fail = () => { throw new Error("cannot list"); };
  expect(() => preflight(dir, ["--grep", "@sg:no:"], fail)).toThrow(/registered-case-id/);
  expectRemoved([]);
  expect(() => preflight(dir, ["--grep", "@sg:engine-host:"], fail)).toThrow(/cannot list/);
  expectRemoved(["engine-host"]);
  expect(() => preflight(dir, [], fail)).toThrow(/cannot list/);
  expectRemoved(["results", "engine-host", "react-descriptor-host"]);
});

it.each([
  { broken: "react-descriptor-host", args: ["--grep", "@sg:required:"], removed: ["results"] },
  { broken: "results", args: ["--grep", "@sg:react-descriptor-host:"], removed: ["react-descriptor-host"] },
  { broken: "engine-host", args: ["--grep", "@sg:engine-host:"], removed: ["engine-host"] },
  { broken: "react-descriptor-host", args: ["--list"], removed: [] },
  { broken: "results", args: ["--grep", "@sg:unknown:"], removed: [] },
  { broken: "results", args: [], removed: ["results", "engine-host", "react-descriptor-host"] },
])("cleans the target even when $broken has malformed JSON ($args)", ({ broken, args, removed }) => {
  const { dir, manifest, expectRemoved } = fixture();
  writeFileSync(manifest(broken), "[");
  expect(() => preflight(dir, args, () => [])).toThrow(SyntaxError);
  expectRemoved(removed);
});

it("clears all matching reports before rejecting a duplicate registration across hosts", () => {
  const { dir, manifest, expectRemoved } = fixture();
  writeFileSync(manifest("engine-host"), readFileSync(manifest("results")));
  expect(() => preflight(dir, ["--grep", "@sg:required:"], () => [])).toThrow(/Duplicate component case/);
  expectRemoved(["results", "engine-host"]);
});

it("clears a filtered report when an unrelated manifest is missing or fails schema validation", () => {
  for (const missing of [true, false]) {
    const { dir, manifest, expectRemoved } = fixture();
    if (missing) rmSync(manifest("results"));
    else writeFileSync(manifest("results"), "[]");
    expect(() => preflight(dir, ["--grep", "@sg:engine-host:"], () => [])).toThrow(missing ? /ENOENT/ : /nonempty/);
    expectRemoved(["engine-host"]);
  }
});
