---
name: l-release
description: "Release @takazudo/zudo-sg (engine) and/or create-zudo-sg (initializer) through packages/styleguide/RELEASE.md, judging and recording each package separately. Use for 'release zudo-sg', 'cut a release', 'release create-zudo-sg', 'bump version', or a release dry run."
---

# l-release

Canonical release entry for every agent. It adds agent behaviour only:
**`packages/styleguide/RELEASE.md` is the procedure** (package contract, steps
1–9, Recovery). If this file and the runbook disagree, the runbook wins; fix
this file.

## Arguments

| Argument | Effect |
| --- | --- |
| none | combined run: step 2 judges the engine and the initializer separately |
| `engine` / `create-zudo-sg` / `initializer` | restrict the run to that one package; the other is not judged, prepared or dispatched |
| `major` / `minor` / `patch` / `X.Y.Z` | explicit version selection in step 2 (the engine in a combined run, else the named package) |
| `--confirm` | print the step 2 proposal and wait for one confirmation |
| `--dry-run` | steps 1–6 only; stop after the non-publishing coordinator dry run |
| `cancel` | Recovery → "Gate/CI failure before tagging" for the prepared release |

## Behaviour

- **One decision.** Without `--confirm`, invoking this skill is the owner's
  release decision: print the proposal and continue. With `--confirm`, ask
  once. Never add further routine prompts.
- **Start and resume with state, not memory.** Run
  `node scripts/release/release.mjs preflight`, then `status` for each
  selected package, and `node scripts/agent-workflows/round.mjs status` for
  the branch model. Continue at the stage `status` reports. Never repeat a
  finished stage, never bump because finalization failed, never move a tag.
- **Per package, always apart.** Decide, prepare, gate, integrate, dispatch
  and report the engine and the initializer as separate records: version,
  candidate SHA, coordinator run, publisher run, publish outcome, finalize
  outcome. The engine goes first; if it did not reach npm, do not start the
  initializer.
- **Generated site.** The initializer's output is part of what ships. Its gate
  includes `pnpm check:create-template` and
  `pnpm verify:create-zudo-sg --published-engine`, which scaffolds, installs,
  builds and starts a generated site. An engine minor/major also requires an
  initializer release (RELEASE.md step 2).
- **Candidate.** Pin it with `release.mjs pick-candidate` and pass that exact
  SHA to every dispatch. Never swap it for a newer `main` on your own; a
  resume keeps the SHA the tag or publication already carries.
- **Integration route.** Use the PR route (regular merge commit) unless the
  session may push `main` directly. Cloud sessions always use the PR route.
- **Dispatch.** Prefer `release.yml` through the runbook's "Dispatch routes"
  (REST, then GitHub MCP, then the Actions UI with exact inputs). Never create
  or use an npm token or PAT, never run `npm publish`/`pnpm publish`, never
  bypass a ruleset. An agent never creates or pushes a release tag itself: the
  local tag push in RELEASE.md step 7 is the owner's fallback only. If the
  `tag` job fails (403/422) and no dispatch route works, stop and report.
- **Heavy gates.** Run `pnpm b4push` and other long suites in the background
  when the client supports it. An environment that cannot run a local gate
  says which one and why; the hosted publisher still runs the release gates.

## Develop rounds

Only once a `develop` branch exists: follow RELEASE.md "Develop rounds".
`round.mjs status` says which model is active; `round.mjs plan --expect-head
<sha>` freezes the reviewed head and refuses a stale one. `develop` never
publishes, tags or deploys production.

## Report

Per RELEASE.md step 9, one block per package, publication and finalization
outcomes apart, with run URLs.
