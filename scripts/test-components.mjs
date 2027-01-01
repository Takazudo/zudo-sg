import { readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { parseCases, checkDiscovery, caseTag } from "@takazudo/zudo-sg/testing";
import { runPackedSuite } from "./lib/component-host.mjs";

const args = process.argv.slice(2);
const config = "playwright.components.config.ts";
const listOnly = args.length === 1 && args[0] === "--list";
const filter = args.length === 2 && args[0] === "--grep" ? args[1] : undefined;
const command = ["exec", "playwright", "test", "-c"];

function flatten(suite) {
  // Playwright's JSON reporter strips the leading @ from tags.
  return [...suite.specs.flatMap(spec => spec.tests.map(() => spec.tags.map(tag => "@" + tag))), ...(suite.suites ?? []).flatMap(flatten)];
}

function discover(cwd, filename) {
  const cases = parseCases(JSON.parse(readFileSync(join(cwd, "component-tests.json"), "utf8")));
  const list = JSON.parse(execFileSync("pnpm", [...command, filename, "--list", "--reporter=json"], { cwd, encoding: "utf8" }));
  checkDiscovery(cases, list.suites.flatMap(flatten));
  return cases;
}

const suites = new Map([["root", discover(".", config)]]);
for (const name of ["engine-host", "react-descriptor-host"]) {
  suites.set(name, discover(join("component-hosts", name), resolve("component-hosts", config)));
}
const all = parseCases([...suites.values()].flat());
if (listOnly) {
  for (const c of all) console.log(caseTag(c.caseId), c.title);
} else {
  if (args.length && !all.some(c => caseTag(c.caseId) === filter)) {
    throw new Error("Expected --list or --grep @sg:<registered-case-id>:");
  }
  for (const [name, cases] of suites) {
    if (filter && !cases.some(c => caseTag(c.caseId) === filter)) continue;
    if (name === "root") execFileSync("pnpm", [...command, config, ...args], { stdio: "inherit" });
    else {
      rmSync(`component-report/${name}.json`, { force: true });
      await runPackedSuite(name, args, discover);
    }
  }
}
