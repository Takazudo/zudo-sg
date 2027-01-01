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

Run `.agents/skills/l-release/SKILL.md` restricted to `engine` instead, with
the argument mapped:

| Argument | l-release |
| --- | --- |
| none | `engine` (version judged by RELEASE.md step 2) |
| `major` / `minor` / `patch` | `engine <level>` |

The old flow waited for confirmation before bumping and before tagging; keep
that by passing `--confirm`.
