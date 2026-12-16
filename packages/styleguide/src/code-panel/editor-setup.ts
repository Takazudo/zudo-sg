// Editor factory — the dynamic-import payload.
//
// SSR-safety: `@takazudo/zudo-editor/code` (and the CodeMirror graph it owns)
// is imported only from THIS module, which is reached via a dynamic `import()`
// from the browser-only code-panel island. That keeps the editor subgraph off
// zfb's neutral SSR esbuild platform. Do NOT statically import this module
// from any page or SSR module.

import {
  createCodeEditor,
  type CodeEditor,
  type Extension,
} from "@takazudo/zudo-editor/code";

export interface CreateEditorOptions {
  /** "css" enables the CSS language (live-injection buffer); else TS/JSX. */
  language: "css" | "tsx";
  /** Whether the editor is editable (false = read-only source view). */
  editable: boolean;
  /** Accessible name for the editor's `.cm-content` (role="textbox"). */
  label?: string;
  /** Fired on every document change with the full text. */
  onChange?: (value: string) => void;
  /**
   * Host extensions appended after the engine theme. The theme is low
   * precedence, so these win on a conflicting property.
   */
  extensions?: readonly Extension[];
}

export function createEditorView(
  doc: string,
  parent: HTMLElement,
  opts: CreateEditorOptions,
): CodeEditor {
  return createCodeEditor({
    parent,
    text: doc,
    language: opts.language,
    editable: opts.editable,
    label: opts.label,
    onChange: opts.onChange,
    extensions: opts.extensions,
  });
}
