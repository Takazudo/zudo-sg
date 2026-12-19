# A shared React library in Astro and zudo-sg

The `mise.toml` pins (Node 26.15.0 and pnpm 12.29.0) run this workspace. The repository fixture expects
packed engine, React adapter and Vite adapter tarballs in `.tarball/` named
`zudo-sg-engine.tgz`, `zudo-sg-react.tgz` and `zudo-sg-vite.tgz`. The initializer
replaces these file references with package ranges for published consumers.
Use local tarballs until the adapters are released.

```sh
pnpm install
pnpm check
pnpm build
pnpm dev
```

Open the printed catalog URL at `/components/counter`. In a second terminal run
`pnpm dev:website` and visit the URL Astro prints. Change the button styles in
`packages/ui/src/controls.module.css` or edit `Counter.tsx` to see both apps update.
The website renders the card, form field and buttons as static HTML. The counter
and theme provider hydrate with `client:load`. The story modules contain controls
and wrappers and are only imported by the preview.

To deploy the catalog below `/styleguide/`, use
`ZUDO_SG_BASE=/styleguide/ pnpm build:catalog` and serve `apps/styleguide/dist`
at the `/styleguide/` prefix. Set the same variable for `pnpm dev`. The Astro website
build lives separately in `apps/website/dist`.

For an existing workspace, generate into an empty sibling directory and copy
only `apps/styleguide` into a new, unused workspace folder. Adjust the root,
story glob and token stylesheet in `catalog.mjs`. Add the React adapter to
the library's development dependencies for story types. Keep stories out of
the production entry points.
