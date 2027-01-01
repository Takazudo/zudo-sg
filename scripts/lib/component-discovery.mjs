import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { caseTag, checkDiscovery, parseCases } from "@takazudo/zudo-sg/testing";

export function readCases(cwd) {
  return parseCases(JSON.parse(readFileSync(join(cwd, "component-tests.json"), "utf8")));
}

// If the selected manifest itself is unreadable, a prior result can identify
// a stale output to remove. It can never register or select a case to run.
function reportedCase(output, filter) {
  try {
    const { results } = JSON.parse(readFileSync(output, "utf8"));
    return results.some(row => caseTag(row.caseId) === filter);
  } catch {
    return false;
  }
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
  // Finish resolving ownership even when an earlier host is broken. Defer
  // both manifest errors and cross-host duplicate checks until cleanup.
  const registered = [];
  const failures = [];
  for (const suite of suites) {
    try {
      registered.push({ ...suite, cases: readCases(suite.cwd) });
    } catch (error) {
      failures.push({ suite, error });
    }
  }
  const selected = registered.filter(s => !filter || s.cases.some(c => caseTag(c.caseId) === filter));
  if (filter) {
    selected.forEach(clear);
    if (!selected.length) {
      for (const { suite } of failures) if (reportedCase(suite.output, filter)) clear(suite);
    }
  }
  if (failures.length) throw failures[0].error;
  const all = parseCases(registered.flatMap(suite => suite.cases));
  if (!listOnly && args.length && (!filter || !selected.length)) {
    throw new Error("Expected --list or --grep @sg:<registered-case-id>:");
  }
  for (const suite of registered) checkDiscovery(suite.cases, listTags(suite.cwd, suite.name));
  return { all, selected, listOnly };
}
