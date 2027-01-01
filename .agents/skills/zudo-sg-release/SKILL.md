---
name: zudo-sg-release
description: "Alias of l-release kept for Codex compatibility ($zudo-sg-release): release the engine and/or the initializer through packages/styleguide/RELEASE.md, including a dry run or resuming a failed release."
---

# zudo-sg-release (alias)

Run `.agents/skills/l-release/SKILL.md`. Behaviour kept from the former Codex
adapter:

- The request is the decision: print the proposal and continue.
- "dry run" in the request means `--dry-run` (stop after step 6).
- A request to resume or recover a failed release goes to
  `.agents/skills/l-release-recover/SKILL.md`.
- Use `GH_TOKEN`, `gh auth` or the GitHub connector tools for GitHub; an
  unauthenticated `gh` alone does not prove dispatch is unavailable. If no
  route can dispatch, stop after integration, name the missing permission and
  give the Actions UI link with the exact inputs.
