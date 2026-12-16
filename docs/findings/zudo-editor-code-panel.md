# Code panel → `@takazudo/zudo-editor`

Status: **implemented** against `@takazudo/zudo-editor@0.1.5`, which publishes
the `./code` entry specified below. The notes under "Required change" are the
request that 0.1.5 fulfilled; the follow-up section is what this branch does.
Version stays `0.15.2` until `release.mjs prepare`. Recommended release:
**0.16.0** (pre-1.0 minor), because the five CodeMirror packages move from
engine dependencies to required host peers.

Inspected package: `@takazudo/zudo-editor@0.1.4` (npm `latest`, published
2026-12-16). It is a Markdown / plain-text editor. CodeMirror is **not
bundled**; `dist/index.js` imports the peers below, and `package.json` has
no `dependencies` field.

## Inventory (zudo-sg 0.15.2, before this branch)

Direct runtime dependencies, `packages/styleguide/package.json` only.
Before this branch, `create-zudo-sg` templates and fixtures did not declare
CodeMirror or Lezer. The tables below are that baseline. This branch removes
the seven direct dependencies, deletes `editor-theme.ts`, and mounts
`createCodeEditor` from `@takazudo/zudo-editor/code`.

| Specifier | Range | Lock |
| --- | --- | --- |
| `@codemirror/commands` | `^6.11.2` | 6.11.2 |
| `@codemirror/lang-css` | `^6.3.1` | 6.3.1 |
| `@codemirror/lang-javascript` | `^6.2.5` | 6.2.5 |
| `@codemirror/language` | `^6.13.1` | 6.13.1 |
| `@codemirror/state` | `^6.7.6` | 6.7.6 |
| `@codemirror/view` | `^6.44.2` | 6.44.3 |
| `@lezer/highlight` | `^1.2.5` | 1.2.5 |

Transitive, not declared by the engine: `@codemirror/autocomplete@6.20.3`,
`@codemirror/lint@6.9.7`, `@codemirror/streamparser@6.0.0`,
`@lezer/common@1.5.3`, `@lezer/css@1.3.3`, `@lezer/javascript@1.5.4`,
`@lezer/lr@1.4.11`.

The only resolution pin is `pnpm-workspace.yaml` → `overrides."@codemirror/view": "6.44.3"`.
No Vite or zfb `optimizeDeps` / alias entry names CodeMirror. The override
is workspace-local and is **not** published. The published range `^6.44.2`
is what resolves to view 6.44.3 in a host that already pinned
`@codemirror/language`, `@codemirror/commands`, and `@codemirror/lang-javascript`
to the view **6.43.15** line. Two `EditorView` classes then load, and the
highlight extension never attaches.

Imports (all under `packages/styleguide/src/code-panel/`):

| File | Role |
| --- | --- |
| `editor-setup.ts` | `EditorView` factory. Dynamic-import boundary. TSX = `javascript({ jsx: true, typescript: true })`, CSS = `css()`. Line numbers, history, default + history keymaps, line wrapping, `readOnly` / `editable`, active line only when editable, optional `aria-label`, `onChange`, host `extensions` last. |
| `editor-theme.ts` | `Prec.low` chrome theme + `HighlightStyle` driven by `var(--sg-code-*)`. |
| `source-editor.tsx` | Island. Type-only `EditorView` / `Extension`. Dynamic `import("./editor-setup.js")`. `<pre>` fallback until mount. |
| `code-panel.tsx` | Read-only `language="tsx"` source per variant; editable `language="css"` Live CSS buffer. Copy button is separate. |
| `__tests__/editor-highlighting.test.ts` | `forceParsing`, `EditorState.readOnly`, `EditorView.exceptionSink`, `.cm-line span`. |
| `__tests__/editor-setup.test.ts` | `.cm-content` `aria-label`. |
| `__tests__/editor-theme.test.ts` | `.cm-activeLine` only when editable; host `EditorView.theme` wins on `.cm-gutters`. |
| `__tests__/module-identity.test.ts` | One resolved copy of `@lezer/common`, `@lezer/highlight`, `@codemirror/language`, `@codemirror/state`. |
| `__tests__/editor-theme-contrast.test.ts` | WCAG of the sixteen `--sg-code-*` literals in `styles.css`. No CodeMirror import. |
| `scripts/verify-retained-lezer-lock.mjs` | Packed-engine proof that a retained old `@lezer/common` splits identity. |
| `e2e/smoke.spec.ts` | `.cm-content` text, accessible names, `.cm-line span[class]` on source and Live CSS. |

`SourceEditorProps.extensions` is a public contract (`packages/styleguide/README.md`,
`src/content/docs/architecture/tokens-and-preview-css.mdx`). `CodePanel` does
not accept extensions (island props must be JSON).

There is no fold gutter today. Folding must not appear as part of this swap.

## What 0.1.4 already covers

`createEditor` (`@takazudo/zudo-editor`): `readOnly`, `lineNumbers` (default
**off**), `wrap` (default on), `contentAttributes["aria-label"]`, `onChange`,
`destroy`, history, default keymap. `configure({ readOnly, lineNumbers, wrap })`.
`sideEffects: false`. `document` is touched inside `settings()`, not at
module init, so a dynamic `import()` can stay off the SSR graph.

`@takazudo/zudo-editor/editing` `editingTools()` adds fold gutter, search,
autocomplete, active line, and `defaultHighlightStyle`. Active line is not
gated on editable, and the extra chrome is not in the code panel today.
Fenced highlighting (`fencedTokenClasses`) applies only inside Markdown
fences and only for comment / keyword / type / string / number / other.
It does not color a TSX or CSS document, and it does not read `--sg-code-*`.

Required peers (not optional): `@codemirror/commands@^6.10.4`,
`@codemirror/lang-markdown@^6.5.0`, `@codemirror/language@^6.12.4`,
`@codemirror/state@^6.7.1`, `@codemirror/view@^6.43.8`.
Dev pins include view **6.43.15**. The README install line names view
**6.44.2**. Do not "fix" that by raising the peer floor to `^6.44.2`; that
is the range that splits a host locked to the 6.43.15 view line.

`src/internal/index.ts` exports `mountView(parent, text, extensions, onChange)`.
It is not in `package.json` `exports`, and `dist/internal/index.d.ts` is not
shipped. Importing it from zudo-sg would keep every CodeMirror import here.
That is not the swap.

## Required `@takazudo/zudo-editor` change

Add a public entry `@takazudo/zudo-editor/code`. Do not fold this into
`createEditor` (that function's document language is Markdown or plain text,
fixed at creation). Suggested files:

- `src/code.ts` — `createCodeEditor`, re-export type `Extension` from `@codemirror/state`
- `src/code-theme.ts` — the theme below
- `package.json` `exports["./code"]` → `dist/code.js` / `dist/code.d.ts`
- peers or dependencies for the two languages and `@lezer/highlight` (below)

```ts
import type { Extension } from "@codemirror/state";

export type { Extension };

export type CodeLanguage = "tsx" | "css";

/** CSS color strings. The engine passes `var(--sg-code-*)`. */
export interface CodeEditorTheme {
  fg: string;
  bg: string;
  cursor: string;
  selectionBg: string;
  gutterFg: string;
  gutterBg: string;
  activeLineBg: string;
  keyword: string;
  string: string;
  number: string;
  comment: string;
  function: string;
  property: string;
  type: string;
  tag: string;
  attribute: string;
}

export interface CodeEditorOptions {
  parent: HTMLElement;
  text: string;
  language: CodeLanguage;
  /** Default false. Source panel passes true for Live CSS only. */
  editable?: boolean;
  /** Default true. Always on in the code panel. */
  lineNumbers?: boolean;
  /** Default true. */
  wrap?: boolean;
  /** Sets `aria-label` on `.cm-content`. Omit the attribute when absent. */
  label?: string;
  onChange?: (text: string) => void;
  /**
   * Appended after the low-precedence theme so they win on equal
   * specificity. Read once at creation.
   */
  extensions?: readonly Extension[];
  /** Default is the `--sg-code-*` map in `sgCodeTheme`. */
  theme?: CodeEditorTheme;
}

export interface CodeEditor {
  getText(): string;
  /** Editable only. Same splice the Live CSS test performs via `view.dispatch`. */
  replace(from: number, to: number, insert: string): void;
  destroy(): void;
}

export function createCodeEditor(options: CodeEditorOptions): CodeEditor;

export const sgCodeTheme: CodeEditorTheme;
```

`sgCodeTheme` values are `var(--sg-code-<token>)` for every field above
(`selectionBg` → `--sg-code-selection-bg`, `gutterFg` → `--sg-code-gutter-fg`,
`gutterBg` → `--sg-code-gutter-bg`, `activeLineBg` → `--sg-code-active-line-bg`).

Behavior that must match `editor-setup.ts` / `editor-theme.ts`:

1. Language. `"tsx"` → `javascript({ jsx: true, typescript: true })` from
   `@codemirror/lang-javascript`. `"css"` → `css()` from `@codemirror/lang-css`.
   No Markdown parser on this entry.
2. Extension order: `lineNumbers()` (when enabled), `history()`,
   `keymap.of([...defaultKeymap, ...historyKeymap])`, the language,
   **then** the theme at `Prec.low`, `EditorView.lineWrapping` when wrap,
   `EditorState.readOnly.of(!editable)`, `EditorView.editable.of(!!editable)`,
   `highlightActiveLine()` and `highlightActiveLineGutter()` **only when
   editable**, `EditorView.contentAttributes.of({ "aria-label": label })`
   only when `label` is a string, an update listener that calls `onChange`
   with the full document when `docChanged`, then `extensions`.
3. Theme, both `Prec.low`, colors taken from `CodeEditorTheme`:
   - `EditorView.theme`: `&` color/background, `.cm-content` caret,
     `.cm-cursor` / `.cm-dropCursor` border, focused and unfocused
     `.cm-selectionBackground`, `.cm-content ::selection`,
     `.cm-gutters` color/background/`border: none`,
     `.cm-activeLine` and `.cm-activeLineGutter` background.
   - `syntaxHighlighting(HighlightStyle.define([...))` with `@lezer/highlight`
     tags: `keyword`; `string` + `special(string)` + `regexp` + `escape`;
     `number` + `bool` + `null` + `atom` + `unit` + `color`; `comment` italic;
     `function(variableName)` + `function(propertyName)` + `macroName`;
     `propertyName` + `definition(propertyName)`; `typeName` + `className` +
     `namespace`; `tagName`; `attributeName`; `invalid` uses the keyword color.
4. Do not add `editingTools()` (fold gutter, search, autocomplete, rectangular
   selection). Do not set `tabindex="0"` on read-only content; `createEditor`
   does, the code panel does not.
5. DOM stays CodeMirror's: `.cm-editor`, `.cm-content` (`role="textbox"`),
   `.cm-line span`, `.cm-gutters`, `.cm-activeLine`, `.cm-activeLineGutter`.
   `contenteditable` is `"false"` when read-only and `"true"` when editable.
6. SSR: no `document` access at module evaluation. Callers dynamic-import
   `@takazudo/zudo-editor/code`.
7. `replace` is a no-op (or throws) when read-only. When editable it replaces
   the range and notifies `onChange`.

This entry is the exception to zudo-editor ADR 2 ("no engine object crosses
the public API"): `Extension` is re-exported so hosts can keep passing
CodeMirror extensions through `SourceEditor`. Do not export `EditorView`.

### Peers

Keep `@codemirror/view` at `^6.43.8`. Do not raise it to `^6.44.2`.

Add, as **dependencies** of zudo-editor (not of zudo-sg), ranges that accept
the copies already on the 6.43.15 view line:

- `@codemirror/lang-javascript`: `^6.2.5` (6.2.5 depends on `@codemirror/view` `^6.17.0`)
- `@codemirror/lang-css`: `^6.3.1` (6.3.1 does not depend on view directly)
- `@lezer/highlight`: `^1.2.5`

They must resolve to the same `@codemirror/view`, `@codemirror/language`,
`@codemirror/state`, and `@lezer/common` instance as the required peers.
Prefer peerDependencies for those three if a dependency would nest a second
view; the host then installs them once next to the existing five peers.
Either way zudo-sg must not declare them.

## zudo-sg follow-up once that entry exists

Done on this branch (`@takazudo/zudo-editor@0.1.5`). The mapping is what landed:

| Today | Replacement |
| --- | --- |
| `createEditorView` in `editor-setup.ts` | dynamic `import("@takazudo/zudo-editor/code")` then `createCodeEditor`. Delete direct `@codemirror/*` and `@lezer/*` imports. |
| `editor-theme.ts` | `theme: sgCodeTheme` (or omit `theme` to take that default). Delete the file. |
| `SourceEditorProps.extensions` | `import type { Extension } from "@takazudo/zudo-editor/code"`. Still not accepted by `CodePanel`. |
| `packages/styleguide` dependencies on CodeMirror and Lezer | Remove all seven. Add `@takazudo/zudo-editor` at the version that ships `./code`. |
| Required zudo-editor peers (`commands`, `lang-markdown`, `language`, `state`, `view`) | Do **not** re-declare them as dependencies (a direct `view` range is the split). Declare the same ranges as **peerDependencies** of `@takazudo/zudo-sg` so a fresh host is told to install one stack, and document them on the install line in `packages/styleguide/README.md` and the `create-zudo-sg` template. |
| `pnpm-workspace.yaml` view override `6.44.3` | Remove it in the same change. It forces the version that splits consumer locks. |
| `module-identity.test.ts`, `verify-retained-lezer-lock.mjs` | Retarget: the packed engine's `package.json` lists no `@codemirror/*` or `@lezer/*` dependencies, and one view copy resolves from the editor peers. Do not delete the assertions. |
| Highlight / label / theme tests | Keep the DOM assertions (token text, `aria-label`, active line only when editable, gutter rule order). `forceParsing` / `exceptionSink` / `EditorView.theme` need `@codemirror/view` and `@codemirror/language` as **devDependencies** only if the public `extensions` contract is still a CodeMirror `Extension`. They must resolve to the peer copy, not a second view. |
| Changelog / version | No bump in the implementation PR. `packages/styleguide/RELEASE.md` writes `doc/src/content/docs/changelog/zudo-sg/X.Y.Z.mdx` during `release.mjs prepare`. Scheme B: this is a behavior-preserving dependency change (patch) unless dropping the direct dependency breaks install for hosts that do not already have the peers (call that out; it may be a minor under pre-1.0 if treated as breaking). |

## Version and changelog

This branch does not bump `packages/styleguide/package.json` (still `0.15.2`).
The release flow does not expect a changelog page until `prepare`.
