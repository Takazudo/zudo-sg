import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { parseCases, checkDiscovery, caseTag } from "@takazudo/zudo-sg/testing";

const args = process.argv.slice(2);
const cases = parseCases(JSON.parse(readFileSync("component-tests.json", "utf8")));
const command = ["exec", "playwright", "test", "-c", "playwright.components.config.ts"];
const list = JSON.parse(execFileSync("pnpm", [...command, "--list", "--reporter=json"], { encoding: "utf8" }));
function flatten(suite) {
  return [...suite.specs.flatMap(spec => spec.tests.map(() => spec.tags.map(tag => "@" + tag))), ...(suite.suites ?? []).flatMap(flatten)];
}
checkDiscovery(cases, list.suites.flatMap(flatten));
if (args.length && !(args.length === 1 && args[0] === "--list") &&
    !(args.length === 2 && args[0] === "--grep" && cases.some(c => caseTag(c.caseId) === args[1]))) {
  throw new Error("Expected --list or --grep @sg:<registered-case-id>:");
}
execFileSync("pnpm", [...command, ...args], { stdio: "inherit" });
