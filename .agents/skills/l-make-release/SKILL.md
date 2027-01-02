---
name: l-make-release
description: "Alias of l-release kept for compatibility: release @takazudo/zudo-sg and create-zudo-sg from one invocation through packages/styleguide/RELEASE.md. Triggers on 'make a release', 'release the initializer', and the l-release triggers."
---

# l-make-release (alias)

Run `.agents/skills/l-release/SKILL.md` with the same arguments. Nothing
differs: `engine` / `create-zudo-sg` / `initializer`, `major` / `minor` /
`patch` / `X.Y.Z`, `--confirm`, `--dry-run` and `cancel` keep their meaning,
and invoking it is the release decision unless `--confirm` is given.
