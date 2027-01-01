import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from "@playwright/test/reporter";
import type { Outcome } from "./index.js";

export default class ComponentReporter implements Reporter {
  private readonly file: string;
  private tests: TestCase[] = [];
  private identities = new Set<string>();
  private incomplete = false;

  constructor({ outputFile = "component-report/results.json" } = {}) {
    this.file = outputFile;
  }

  onBegin(_config: FullConfig, suite: Suite) {
    this.tests = suite.allTests();
    rmSync(this.file, { force: true });
  }

  onError() { this.incomplete = true; }

  onTestEnd(_test: TestCase, result: TestResult) {
    const annotation = result.annotations.find(a => a.type === "sg-build");
    if (annotation?.description) this.identities.add(annotation.description);
    else if (result.status !== "skipped") this.incomplete = true;
    if (result.status === "interrupted") this.incomplete = true;
  }

  async onEnd(run: FullResult) {
    const ids = new Set<string>();
    const results = this.tests.map(test => {
      const tags = test.tags.filter(tag => tag.startsWith("@sg:"));
      const caseId = tags[0]?.match(/^@sg:([a-z0-9-]+):$/)?.[1];
      const last = test.results.at(-1);
      if (!caseId || ids.has(caseId) || tags.length !== 1 || !last) {
        this.incomplete = true;
        return null;
      }
      ids.add(caseId);
      const status: Outcome = last.status === "skipped" ? "Skipped"
        : last.status !== "passed" || test.expectedStatus !== "passed" ? "Failed"
        : test.outcome() === "flaky" ? "Flaky" : "Passed";
      return { caseId, status };
    });
    const complete = !this.incomplete && this.identities.size === 1 && results.length > 0 &&
      (run.status === "passed" || run.status === "failed");
    const { buildId, digest } = complete ? JSON.parse([...this.identities][0]!) : {};
    mkdirSync(dirname(this.file), { recursive: true });
    writeFileSync(this.file, JSON.stringify({
      version: 1, buildId, digest, complete, selected: this.tests.length, results: complete ? results : [],
    }, null, 2));
    if (!complete) return { status: "failed" as const };
  }
}
