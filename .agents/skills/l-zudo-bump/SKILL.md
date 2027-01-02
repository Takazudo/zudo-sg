---
name: l-zudo-bump
description: "Plan (and, on the owner's request, apply) a bump of the exact-pinned first-party @takazudo/* dependencies on their current channel across the workspace, tools/deploy and the fixtures. Dry run first. Use for 'bump zudo deps', 'update zfb/zudo-doc', or /l-zudo-bump."
---

# l-zudo-bump

First-party `@takazudo/*` packages (zfb family, zudo-doc, zdtp, mdx-formatter,
design-token-lint, ...) are pinned exactly and bumped together by hand
(`DEPENDENCIES.md` "Pins and versions"). They are excluded from the
24-hour release-age window (`minimumReleaseAgeExclude: '@takazudo/*'`), so a
fresh upstream release can be adopted at once.

## Steps

1. Check ownership first: open PRs and issues that touch the same manifests
   (Dependabot PRs, release preparation such as #1216). Coordinate; do not
   overwrite another branch's work.
2. Plan (read-only), once per scope, because each has its own manifests and
   install settings:

   ```sh
   for scope in root deploy fixtures; do
     node scripts/agent-workflows/deps.mjs plan --group zudo --scope "$scope" --json > "zudo-$scope.json"
   done
   ```

   Each pin stays on its current channel: a stable pin moves to the newest
   stable `latest`, a prerelease pin to the newest `next`. A major (or a 0.x
   minor) is listed under decisions, not planned, because it would also move
   the engine's peer floors to a breaking range. Workspace,
   `file:`, `link:` and `catalog:` specs are resolved, never rewritten.
   Version-pinned `minimumReleaseAgeExclude` entries (zfb native binaries,
   `zfb-slugify`) in the root and fixture workspace files are listed as
   `exclusionMoves` and move with the pin. Families that must move together
   (zfb, zfb-runtime, zfb-md-wasm) must land in every scope together.
3. Read each upstream changelog between the old and new version, and list the
   expected impact in the plan.
4. Only when the owner asked for the update:
   `node scripts/agent-workflows/deps.mjs apply --plan zudo-<scope>.json` for
   each scope applies exactly the reviewed plan (it re-resolves first and
   writes nothing if anything changed or failed). Then:
   - `pnpm install` at the root, and in `tools/deploy` if its manifest moved
     (fixtures have no lock; the packed-install proofs resolve them);
   - `pnpm sync:create-template` when `fixtures/engine-host` moved (never edit
     the template by hand), then `pnpm check:create-template`;
   - `pnpm check:peer-floors` (engine peer ranges are `^<root pin>`);
   - `pnpm check`, `pnpm test:unit`, `pnpm build`, `pnpm build:doc`.
5. A bug found in an upstream package is reported as an issue on that
   package's repository, not worked around here.

## Never

Publish, tag, deploy, change `mise.toml`/`packageManager` as a side effect,
or add overrides/pins that `DEPENDENCIES.md` says not to add.
