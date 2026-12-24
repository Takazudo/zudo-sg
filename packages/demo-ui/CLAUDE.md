# @zudo-sg/demo-ui

This repo's showcase component library with co-located stories. It is not installed by
the engine or its scaffold and has no other consumer. Exports point at `./src/*`, so
edits reach consumers without a build.

Authoring conventions: `STORIES.md` (§10) and `README.md`.

## Colors

- Three tiers: Tier-1 `--palette-{group}-{n}` ramps feed Tier-2 semantic `:root` roles
  (`bg`, `surface`, `fg`, `muted`, `accent`, `border`, state colors, ...) in
  `styles/colors.css`. Full contract: `STORIES.md` "Three-tier color system".
- Components bind only to Tier-2 semantic utilities (`bg-accent`, `text-fg`,
  `border-border`). Only semantic roles are registered in `styles/wind-tokens.mjs`, so
  there is no `bg-palette-*` utility; do not add one.
- Component replacements use unlayered authored `zc-*` rules so they can override
  utilities emitted before authored CSS.
- This token world is separate from the doc chrome's `--zd-*` tokens in
  `src/styles/global.css`.
