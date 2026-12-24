// #915 / #954: `@codemirror/language`'s highlighter reads Lezer `NodeProp`s whose
// identity is module-local, so a second `@lezer/common` (or a second
// language/state instance) in the graph breaks highlighting or extensions.
// Pin this repo's resolved graph to one instance per identity-sensitive package.
import { createRequire } from "node:module";
import { realpathSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EDITOR_IDENTITY_PACKAGES } from "../../plugins/editor-identity.js";

describe("CodeMirror/Lezer module identity", () => {
  const from = (specifier: string, base: string): string =>
    realpathSync(createRequire(base).resolve(specifier));
  // Identity-sensitive modules are imported by `@takazudo/zudo-editor/code`,
  // which editor-setup reaches. Resolve from that entry, not from this package.
  const setup = createRequire(import.meta.url).resolve("../editor-setup.ts");
  const engine = from("@takazudo/zudo-editor/code", setup);

  const language = from("@codemirror/language", engine);
  const langCss = from("@codemirror/lang-css", engine);
  const langJs = from("@codemirror/lang-javascript", engine);
  const lezerCss = from("@lezer/css", langCss);
  const lezerJs = from("@lezer/javascript", langJs);
  // Every package here declares @lezer/common as its own dependency.
  const commonConsumers = [
    language,
    langCss,
    langJs,
    from("@codemirror/commands", engine),
    from("@codemirror/autocomplete", langCss),
    from("@lezer/highlight", engine),
    from("@lezer/lr", language),
    lezerCss,
    lezerJs,
  ];

  const consumers: Record<(typeof EDITOR_IDENTITY_PACKAGES)[number], string[]> = {
    "@lezer/common": commonConsumers,
    "@lezer/highlight": [engine, language, lezerCss, lezerJs],
    "@codemirror/language": [engine, langCss, langJs, from("@codemirror/commands", engine)],
    "@codemirror/state": [engine, language, langCss, langJs, from("@codemirror/view", engine)],
    "@codemirror/view": [engine, language, langJs, from("@codemirror/commands", engine)],
  };

  it.each(EDITOR_IDENTITY_PACKAGES)("resolves a single %s instance", (specifier) => {
    expect(new Set(consumers[specifier].map((base) => from(specifier, base))).size).toBe(1);
  });
});
