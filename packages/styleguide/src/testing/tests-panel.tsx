"use client";

import { computed, getScope, signal } from "@takazudo/zfb/zudo-react";
import CopyButton from "../code-panel/copy-button.js";
import { caseTag, readResults, type TestCatalog, type TestResults } from "./index.js";

export default function TestsPanel({ catalog, slug }: { catalog: TestCatalog; slug: string }) {
  const scope = getScope();
  const cases = catalog.cases.filter(c => c.slug === slug);
  const variants = [...new Set(cases.map(c => c.variant))];
  const results = signal<TestResults>(new Map());
  let request = 0;

  async function load(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    input.value = "";
    const current = ++request;
    results.value = new Map();
    const report = await file.text().then(text => readResults(text, catalog)).catch(() => "Invalid" as const);
    if (request === current && !scope.abortSignal.aborted) results.value = report;
  }

  return (
    <details data-sg-tests class="mt-vsp-md rounded-md border border-sg-border bg-sg-surface text-sg-fg">
      <summary class="cursor-pointer px-hsp-md py-vsp-xs text-caption leading-normal font-medium hover:bg-sg-surface-2">
        Tests ({cases.length})
      </summary>
      <div class="flex flex-col gap-vsp-sm border-t border-sg-border p-hsp-md text-caption leading-normal">
        <label class="flex flex-wrap items-center gap-hsp-sm text-sg-muted">
          Load local results
          <input type="file" accept=".json,application/json" class="min-w-0 max-w-full"
            on:change={event => void load(event.currentTarget)} />
        </label>
        <div aria-live="polite">
          {variants.map(variant => (
            <section class="py-vsp-2xs">
              <h3 class="font-medium text-small">{variant}</h3>
              <ul>
                {cases.filter(c => c.variant === variant).map(c => (
                  <li data-sg-case={c.caseId} class="flex flex-wrap items-center gap-hsp-sm border-t border-sg-border py-vsp-xs">
                    <span class="flex-1">{c.title}</span>
                    <span class="text-sg-muted">{computed(() => {
                      const value = results.value;
                      return typeof value === "string" ? value : value.get(c.caseId) ?? "Not run";
                    })}</span>
                    <CopyButton label={`Copy command for ${c.title}`}
                      text={`pnpm test:components --grep ${caseTag(c.caseId)}`} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </details>
  );
}
