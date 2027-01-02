---
name: l-deps-bump
description: "Plan (and, on the owner's request, apply) compatible patch/minor updates of third-party dependencies with the 24-hour release-age window, pins, catalogs, aliases and workspace ranges respected. Dry run first; nothing changes when resolution fails. Use for 'update dependencies', 'deps bump', or /l-deps-bump."
---

# l-deps-bump

Third-party dependency updates for the operational roots. `@takazudo/*` is
out of scope here (use `l-zudo-bump`).

## Roots

| Scope | Manifests | Lock |
| --- | --- | --- |
| `root` | `package.json`, `packages/*`, `apps/*`, `doc/` (the pnpm workspace) | `pnpm-lock.yaml` |
| `deploy` | `tools/deploy/package.json` (separate workspace) | `tools/deploy/pnpm-lock.yaml` |
| `fixtures` | `fixtures/astro-react`, `descriptor-host`, `engine-host`, `react-descriptor-host` | none: packed-install proofs resolve them fresh |

`packages/create-zudo-sg/templates/default` is generated from
`fixtures/engine-host`; it is never planned directly.

## Policy

- pnpm 12.29.0 (`packageManager`, `mise.toml`). Releases younger than
  1440 minutes are not proposed (pnpm's default `minimumReleaseAge`), except
  names in the workspace's `minimumReleaseAgeExclude`. Keep the existing
  exclusions and `trustPolicyExclude` entries; do not add new ones to get an
  update through.
- Compatible updates only: patch and minor inside the current major (for
  `0.x`, inside the current minor). A major is listed as "needs a decision".
- Exact pins are kept unless `DEPENDENCIES.md` allows the move (`happy-dom`,
  `msw` and the `@takazudo/*` pins are deliberate).
- `workspace:*`, `file:`, `link:` stay as they are; `catalog:` entries are
  planned in `pnpm-workspace.yaml`; `npm:` aliases are resolved against the
  aliased package.
- Peer ranges are checked against the planned versions; a conflict is a
  blocker, not something to override.

## Steps

1. Check open Dependabot PRs and other branches that touch the same manifests
   (for example #1210 to #1215) and avoid overlapping them.
2. `node scripts/agent-workflows/deps.mjs plan --scope root|deploy|fixtures [--json]`
   — read-only; one resolution pass for the whole plan.
3. Review the plan. Only on the owner's request:
   `node scripts/agent-workflows/deps.mjs apply --plan <file>`. It resolves
   again, compares with the reviewed plan, and writes nothing if any entry
   differs or fails. Then `pnpm install` for each touched root,
   `pnpm audit` before/after comparison, `pnpm check`, `pnpm test:unit`,
   `pnpm build`.

Never publish, tag, deploy or change registry/auth settings.
