# Agent workflows

How project instructions and workflow skills are shared between Claude Code,
Codex and Grok. `node scripts/agent-workflows/check.mjs` enforces this file's
structure.

## Instruction scopes

`AGENTS.md` is the shared source in every maintained scope. The sibling
`CLAUDE.md` starts with the single line `@AGENTS.md` and holds only
Claude-specific items.

| Scope | Shared source | Claude entry | Moved from | Claude-only items |
| --- | --- | --- | --- | --- |
| repository root | `AGENTS.md` | `CLAUDE.md` | root `CLAUDE.md` (commands, workspace, rules) plus a new "Agent workflows" section | session-start bootstrap hook, hand-written Claude skills |
| `doc/` site | `doc/AGENTS.md` | `doc/CLAUDE.md` | `doc/CLAUDE.md` (commands, scaffold ownership, content conventions) | none |
| demo component library | `packages/demo-ui/AGENTS.md` | `packages/demo-ui/CLAUDE.md` | `packages/demo-ui/CLAUDE.md` (color tiers, component rules) | none |
| root docs content | `src/content/AGENTS.md` | `src/content/CLAUDE.md` | `src/content/CLAUDE.md` (frontmatter, admonitions, no cross-links to `doc/`) | none |

Nothing was dropped in the move: each `AGENTS.md` holds its former
`CLAUDE.md` text, with file references updated (`packages/demo-ui/AGENTS.md`).
No published package ships these files. The `doc/` site publishes the
`AGENTS.md` files and `.agents/skills` under `/docs/claude/`.

## Workflow skills

Canonical entries live in `.agents/skills/<name>/SKILL.md` (read directly by
Codex). `scripts/agent-workflows/manifest.mjs` lists them; `generate.mjs`
writes `.claude/skills/<name>/SKILL.md` and `.grok/skills/<name>/SKILL.md`
wrappers that point back to the canonical file.

| Entry | Kind | Replaces |
| --- | --- | --- |
| `l-release` | canonical | the procedure parts of `l-make-release` and `zudo-sg-release` |
| `l-release-audit` | canonical | new (read-only status) |
| `l-release-recover` | canonical | the runbook's Recovery section as an entry point |
| `l-zudo-bump` | canonical | new (first-party `@takazudo/*` pins) |
| `l-deps-bump` | canonical | new (third-party compatible updates) |
| `l-make-release` | alias of `l-release` | former Claude skill; same arguments |
| `zudo-sg-release` | alias of `l-release` | former Codex adapter; same behaviour |
| `zudo-doc-version-bump` | alias of `l-release` (engine) | retired scaffold flow that tagged `v*` by hand |

`.claude/skills/zudo-doc-design-system` and `.claude/skills/zudo-doc-translate`
stay hand-written Claude skills.

## Scripts

| Command | Writes |
| --- | --- |
| `node scripts/agent-workflows/check.mjs` | nothing |
| `node scripts/agent-workflows/generate.mjs [--check]` | the generated wrappers only |
| `node scripts/agent-workflows/round.mjs status` / `plan --expect-head <sha>` | nothing |
| `node scripts/agent-workflows/deps.mjs plan [--scope root\|deploy\|fixtures] [--group third-party\|zudo] [--only <name>[,<name>]] [--json]` | nothing |
| `node scripts/agent-workflows/deps.mjs apply --plan <file>` | manifests, catalog entries and version-pinned age exclusions only, all or nothing |
| `node --test scripts/agent-workflows/contract.test.mjs` | temporary directories only |

## Branches

`main` is the only delivery branch: `main-deploy.yml` deploys production on a
push to `main`, `release.yml` starts only from a dispatch, and the publishers
start only from a release tag or an explicit dispatch, each verifying the
candidate is on `main`. PR Checks and Preview Deploy also run for PRs into
`develop`, so a `develop` branch can be introduced without changing delivery.
Creating and protecting `develop`, and any default-branch change, are
repository settings handled in #1235.
