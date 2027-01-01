---
name: l-release-audit
description: "Read-only audit of the engine and initializer release state (manifest, tag, npm, provenance, GitHub Release, publisher runs, develop round). Use for 'release status', 'audit the release', or before deciding to release or recover."
---

# l-release-audit

Read-only. This skill never writes a file, commits, pushes, tags, dispatches,
re-runs, cancels or publishes. If an answer needs a write, stop and name the
skill that owns it (`l-release` or `l-release-recover`).

## Steps

1. `git fetch origin --prune` and `git ls-remote --tags origin` (remote-tracking
   refs and a listing only; local tags are never pruned, so an owner's unpushed
   fallback tag survives).
2. `node scripts/release/release.mjs preflight` — which GitHub and registry
   access this shell has.
3. For each package (`engine`, `create-zudo-sg`, or only the one named):
   - `node scripts/release/release.mjs status --package <key> [--version X.Y.Z]`
   - when a tag exists: `node scripts/release/release.mjs publisher-runs --package <key> --version X.Y.Z`
4. `node scripts/agent-workflows/round.mjs status` — branch model (main-only
   or develop rounds) and any open round.

## Report

One block per package: manifest version on `main`, last tag, npm state,
provenance identity, GitHub Release, publisher runs with publish and finalize
outcomes apart, and the `stage` with the runbook section that continues it
(RELEASE.md step 1 table). `stop` means a human decision; say which fact
caused it. Network, auth and server errors are **uncertain**, never
"unpublished".
