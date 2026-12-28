import type { TokenVariant } from "../token-spec.js";

/** Recheck the declaration set even when callers assemble their own tab data. */
export function scopedWrites(rows?: readonly TokenVariant[], locked = new Set<string>()) {
  if (!rows) return locked.size ? (name: string) => !locked.has(name) : undefined;
  const allowed = new Set<string>();
  const seen = new Set<string>();
  for (const row of rows) {
    if (locked.has(row.cssVar) || seen.has(row.cssVar) || row.readonly || row.important || row.selector !== ":root" ||
        row.parentSelectors.length || row.atRules.length || row.layer !== null) {
      allowed.delete(row.cssVar);
    } else {
      allowed.add(row.cssVar);
    }
    seen.add(row.cssVar);
  }
  return (name: string) => name === "color-scheme" || allowed.has(name);
}

/** A host can further restrict a token on any tab, even in strict mode. */
export interface PreviewTokenPolicy {
  readonly variants?: readonly TokenVariant[];
  readonly tabs?: readonly {
    tiers: readonly { items: readonly { cssVar: string; readonly?: boolean }[] }[];
  }[];
}

export function previewWrites({ tabs, variants }: PreviewTokenPolicy) {
  const locked = new Set<string>();
  for (const tab of tabs ?? []) {
    for (const tier of tab.tiers) {
      for (const item of tier.items) if (item.readonly) locked.add(item.cssVar);
    }
  }
  return scopedWrites(variants, locked);
}

// Independently bundled same-origin previews share the iframe element. Read
// its host policy at message time, including after remounts and fixture resets.
// The message itself never supplies or overrides permissions.
const policyKey = Symbol.for("@takazudo/zudo-sg/preview-token-policy");
type PolicyFrame = Element & { [policyKey]?: (name: string) => boolean };

export function bindFramePolicy(frame: PolicyFrame, policy: PreviewTokenPolicy) {
  const writable = previewWrites(policy);
  if (writable) frame[policyKey] = writable;
  return () => { if (frame[policyKey] === writable) delete frame[policyKey]; };
}

export function frameAllowsWrite(frame: PolicyFrame | null, name: string) {
  return frame?.[policyKey]?.(name) ?? true;
}
