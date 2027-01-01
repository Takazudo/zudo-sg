import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { caseTag, checkDiscovery, parseCases } from "@takazudo/zudo-sg/testing";

export function readCases(cwd) {
  return parseCases(JSON.parse(readFileSync(join(cwd, "component-tests.json"), "utf8")));
}

export function preflight(root, args, listTags) {
  const listOnly = args.length === 1 && args[0] === "--list";
  const filter = args.length === 2 && args[0] === "--grep" ? args[1] : undefined;
  const suites = ["root", "engine-host", "react-descriptor-host"].map(name => ({
    name,
    cwd: name === "root" ? root : join(root, "component-hosts", name),
    output: join(root, "component-report", name === "root" ? "results.json" : `${name}.json`),
  }));

  // Discovery may fail before any Playwright reporter starts. Invalidate only
  // this invocation's outputs, including packed hosts that haven't run yet.
  const clear = suite => rmSync(suite.output, { force: true });
  if (!args.length) suites.forEach(clear);
  const registered = suites.map(suite => ({ ...suite, cases: readCases(suite.cwd) }));
  const all = parseCases(registered.flatMap(suite => suite.cases));
  if (!listOnly && args.length && !all.some(c => caseTag(c.caseId) === filter)) {
    throw new Error("Expected --list or --grep @sg:<registered-case-id>:");
  }
  const selected = registered.filter(s => !filter || s.cases.some(c => caseTag(c.caseId) === filter));
  if (filter) selected.forEach(clear);
  for (const suite of registered) checkDiscovery(suite.cases, listTags(suite.cwd, suite.name));
  return { all, selected, listOnly };
}
