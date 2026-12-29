// Generic CSS custom-property extractor built on postcss's AST — NOT regex.
// A regex scan of design-token CSS breaks on exactly the constructs such
// files are full of: `@theme { ... }` nesting, `light-dark(var(--a),
// var(--b))` pairs (commas inside parens), multi-layer `oklch(... / ...)`
// shadow values, and trailing `/* ... */` comments on the same line as a
// declaration. postcss parses all of that structurally, so extraction only
// has to walk `Decl` nodes — no hand-rolled brace/paren/comment matching.
//
// Ported from the host's former `scripts/lib/css-var-parser.mjs`; a
// byte-equivalent copy also stays there for the host's own
// `scripts/ui-contrast-pairs.ts`, which is out of this package's scope (it
// parses the ROOT host's own `src/styles/global.css`, not a components-root
// token file).
//
// Strict (default) mode: it does not care which rule/at-rule a declaration lives
// under (`@theme`, plain `:root`, `:root[data-theme="..."]`, ...). Callers
// that need to distinguish sources parse each file separately (see
// ui-token-manifest.ts, which calls this once per CSS file).

import { parse } from "postcss";

/**
 * Collapse a declaration's raw value to a single line with single spaces.
 */
function normalizeValue(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Parse `cssText` and return every `--custom-property: value;` declaration
 * found anywhere in the stylesheet, keyed by property name, value
 * whitespace-normalized.
 *
 * Throws (via postcss) on malformed CSS. Throws explicitly if the same
 * custom property is declared twice with two different values.
 */
export function parseCssCustomProperties(cssText: string): Map<string, string> {
  const root = parse(cssText);
  const vars = new Map<string, string>();
  root.walkDecls((decl) => {
    if (!decl.prop.startsWith("--")) return;
    const value = normalizeValue(decl.value);
    const existing = vars.get(decl.prop);
    if (existing !== undefined && existing !== value) {
      throw new Error(
        `Custom property "${decl.prop}" is declared twice with different values ` +
          `("${existing}" vs "${value}") — this parser assumes each token has one value.`,
      );
    }
    vars.set(decl.prop, value);
  });
  return vars;
}

type Declaration = Omit<import("../../token-spec.js").TokenVariant, "category" | "group" | "readonly">;

/** Parse once per physical input. Delay conflict checks until a name is selected. */
export function parseScopedProperties(files: readonly { file: string; css: string }[]) {
  const declarations = new Map<string, Declaration[]>();
  const places = new Map<Declaration, string>();
  let order = 0;
  for (const { file, css } of files) {
    parse(css).walkDecls((decl) => {
      if (!decl.prop.startsWith("--")) return;
      const selectors: string[] = [];
      const atRules: string[] = [];
      const layers: string[] = [];
      const path: string[] = [];
      for (let node = decl.parent; node && node.type !== "root"; node = node.parent) {
        if (node.type === "rule") {
          selectors.unshift(node.selector);
          path.unshift(node.selector);
        } else if (node.type === "atrule") {
          const rule = ("@" + node.name + " " + node.params).trim();
          atRules.unshift(rule);
          // A nested layer and its dotted spelling share a cascade layer.
          // Keep the original at-rules for display and key conditions separately.
          if (node.name.toLowerCase() === "layer") {
            layers.unshift(node.params);
            if (!node.params) path.unshift(JSON.stringify([file, node.source?.start?.offset]));
          } else {
            path.unshift(rule);
          }
        }
      }
      const start = decl.source!.start!;
      const entry: Declaration = {
        cssVar: decl.prop,
        value: (decl.raws.value?.raw ?? decl.value).trim(),
        selector: selectors.pop() ?? null,
        parentSelectors: selectors,
        atRules,
        layer: layers.length ? layers.join(".") : null,
        important: Boolean(decl.important),
        source: { file, line: start.line, column: start.column },
        order: order++,
      };
      places.set(entry, JSON.stringify([entry.layer, path]));
      const rows = declarations.get(decl.prop) ?? [];
      rows.push(entry);
      declarations.set(decl.prop, rows);
    });
  }
  return {
    has: (name: string) => declarations.has(name),
    select(name: string) {
      const unique = new Map<string, Declaration>();
      for (const entry of declarations.get(name) ?? []) {
        const key = places.get(entry)!;
        const existing = unique.get(key);
        if (existing) {
          if (existing.value !== entry.value || existing.important !== entry.important) {
            const location = (d: Declaration) => d.source.file + ":" + d.source.line + ":" + d.source.column;
            throw new Error(name + " has conflicting declarations in the same scope at " +
              location(existing) + " and " + location(entry));
          }
          continue;
        }
        unique.set(key, entry);
      }
      const rows = [...unique.values()];
      const root = rows.find((row) => row.selector === ":root" && !row.parentSelectors.length && !row.atRules.length);
      return { rows, root };
    },
  };
}
