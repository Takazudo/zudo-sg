---
name: zudo-doc-version-bump
description: "Retired zudo-doc template release flow, kept as an alias: routes a version bump to l-release for the engine. Only runs when invoked by name."
---

# zudo-doc-version-bump (alias)

The former flow came from the zudo-doc scaffold: it bumped the private root
`package.json`, edited a root changelog and pushed a `v*` tag by hand. In this
repository the root is never released and `v*` is the engine's tag namespace,
so that flow would tag a commit the engine publisher then acts on. It is
retired.

Run this alias only when the user names it. Run
`.agents/skills/l-release/SKILL.md` restricted to `engine`, always with
`--confirm`, because the old flow asked before bumping and before tagging:

| Argument | l-release |
| --- | --- |
| none | `engine --confirm` (version judged by RELEASE.md step 2) |
| `major` / `minor` / `patch` | `engine <level> --confirm` |
