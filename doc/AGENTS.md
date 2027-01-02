# zudo-sg Docs

This workspace is the contributor documentation site built with zudo-doc 19.3.1, zfb 10.2.0, MDX, zudo-wind, and zudo-react.

## Commands

- `pnpm dev` — start zfb on port 4323 and `zudo-doc sources watch` beside it.
- `pnpm check` — typecheck config, routes, and MDX.
- `pnpm build` — run `zfb build --strict-plain-css-imports` and generate the static site in `dist/`.
- `pnpm check:html` — validate generated HTML after a build.
- `pnpm setup:doc-skill` — generate and link the `doc-wisdom` skill.

Run commands from `doc/`, or use the `@zudo-sg/doc` workspace filter from the repository root.

## Scaffold ownership

- Keep site choices in `zfb.config.ts` inside the single `defineConfig(zudoDoc({ ... }))` call.
- Keep only the package index re-export and the canonical self-contained docs catch-all under `pages/`.
- Package exports own doc chrome, route context, navigation, schemas, translations, color schemes, content components, and feature islands. Do not recreate a local `pages/lib` chain.
- Keep doc-history metadata hacks out of this workspace: there is no prebuild or precheck hook.
- `src/styles/global.css` starts with the canonical 5.2 scaffold imports. Add only intentional project-specific token or content overrides after them.
- `src/content/docs/` contains getting-started, architecture, development,
  reference, and changelog content. Generated agent-resource
  directories under `src/content/docs/claude*` are not hand-authored.

## Content conventions

- Frontmatter requires `title`; use `sidebar_position` to control ordering and `description` when it improves metadata or search.
- Do not add an h1 in the body; the frontmatter title renders it. Start sections at h2.
- Use relative `.md`/`.mdx` links for authored documentation.
- Directive admonitions such as `:::note` are available without imports.
- Prefer server-rendered JSX. Add a zudo-react island only for required client behavior and keep its page import chain statically discoverable.

## Enabled behavior

Search, image enlargement, dynamic page transitions, `llms.txt`, repository-root
agent instructions and skills, and changelog generation for `@takazudo/zudo-sg` are enabled.
