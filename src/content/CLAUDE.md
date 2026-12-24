# Root docs content

- Frontmatter: `title` is required; `description`, `sidebar_position` and `category`
  are optional. Sidebar order follows `sidebar_position`.
- Do not use h1 (`#`); the frontmatter title renders as h1. Start at `##`.
- Admonitions need no import: `:::note`, `:::tip`, `:::info`, `:::warning`, `:::danger`,
  `:::caution`, `:::details` (collapsible), plus GitHub-style `> [!IMPORTANT]`. Each
  accepts an optional `title`.
- These docs explain the engine from the reader's side. They are independent of the
  `doc/` site; do not link between the two.
