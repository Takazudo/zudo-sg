@AGENTS.md

## Claude Code only

- `.claude/settings.json` runs `.claude/web-bootstrap.sh` at session start. It does
  nothing outside Claude Code on the web.
- `.claude/skills/zudo-doc-design-system` and `.claude/skills/zudo-doc-translate` are
  hand-written Claude skills. Every other `.claude/skills` entry is generated from
  `.agents/skills`.
