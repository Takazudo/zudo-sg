import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { checkDiscovery, caseTag } from "@takazudo/zudo-sg/testing";
import { runPackedSuite } from "./lib/component-host.mjs";
import { preflight, readCases } from "./lib/component-discovery.mjs";

const args = process.argv.slice(2);
const config = "playwright.components.config.ts";
const command = ["exec", "playwright", "test", "-c"];

function flatten(suite) {
  // Playwright's JSON reporter strips the leading @ from tags.
  return [...suite.specs.flatMap(spec => spec.tests.map(() => spec.tags.map(tag => "@" + tag))), ...(suite.suites ?? []).flatMap(flatten)];
}

function listTags(cwd, filename) {
  const list = JSON.parse(execFileSync("pnpm", [...command, filename, "--list", "--reporter=json"], { cwd, encoding: "utf8" }));
  return list.suites.flatMap(flatten);
}

const { all, selected, listOnly } = preflight(".", args, (cwd, name) =>
  listTags(cwd, name === "root" ? config : resolve("component-hosts", config)));
if (listOnly) {
  for (const c of all) console.log(caseTag(c.caseId), c.title);
} else {
  for (const { name, output } of selected) {
    if (name === "root") execFileSync("pnpm", [...command, config, ...args], { stdio: "inherit" });
    else await runPackedSuite(name, args, output, cwd => checkDiscovery(readCases(cwd), listTags(cwd, config)));
  }
}
