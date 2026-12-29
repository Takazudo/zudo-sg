"use client";

import { getScope } from "@takazudo/zfb/zudo-react";
import { readEffectiveToken } from "./effective-token.js";

/** Refresh explicitly so changes to any host selector or media query are visible. */
export default function ScopedTokenValues({ names }: { names: readonly string[] }) {
  const ref = { current: null as HTMLDListElement | null };
  function refresh() {
    const list = ref.current!;
    for (const row of list.querySelectorAll<HTMLElement>("dd")) {
      row.textContent = readEffectiveToken(list, row.dataset.token!) || "Unset";
    }
  }
  getScope().onActivate(refresh);
  return (
    <div>
      <button type="button" class="text-sg-fg underline" on:click={refresh}>Refresh computed values here</button>
      <dl ref={ref} aria-live="polite">
        {names.map(name => <div><dt><code>{name}</code></dt><dd data-token={name} /></div>)}
      </dl>
    </div>
  );
}
