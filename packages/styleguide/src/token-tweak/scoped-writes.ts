import type { TokenVariant } from "../token-spec.js";

/** Recheck the declaration set even when callers assemble their own tab data. */
export function scopedWrites(rows?: readonly TokenVariant[]) {
  if (!rows) return undefined;
  const allowed = new Set<string>();
  const seen = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.cssVar) || row.readonly || row.important || row.selector !== ":root" ||
        row.parentSelectors.length || row.atRules.length) {
      allowed.delete(row.cssVar);
    } else {
      allowed.add(row.cssVar);
    }
    seen.add(row.cssVar);
  }
  return (name: string) => name === "color-scheme" || allowed.has(name);
}
