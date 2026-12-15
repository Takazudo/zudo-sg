# Keep the catalog on zfb and isolate React in a Vite preview

## Context

A team wants the same React component to appear in its Astro site and in a
searchable catalog. Native stories can use the catalog's zudo-react runtime.
React hooks, context, component closures and framework-specific imports need
their own execution environment. The [engine ADR](./styleguide-engine.md)
also requires zfb to discover island directives in individual modules.

## Decision

Keep routing, navigation, tokens, source highlighting and controls in the
zfb application with zudo-doc, zudo-react and zudo-wind. Keep native stories
and descriptor hosts as first-class entry points. Add two optional packages.

- `@takazudo/zudo-sg-react` defines typed stories and owns one ReactDOM root
  per mounted external fixture. It uses the existing external-v1 controller.
  Ordinary updates reconcile the current tree. Full reset disposes it.
- `@takazudo/zudo-sg-vite` runs at build or development time. It parses story
  syntax without importing application modules, validates data against the
  engine, and generates a descriptor module for zfb and a separate lazy
  import map for the frame. The same slug and named export identify the
  controls, source, loader and optional capture.

In development Vite serves the frame and proxies the catalog to zfb. In a
static build zfb writes the site first and Vite adds the frame beneath the
same base. Both paths preserve same-origin validation. Treat every story as
trusted application code. Same-origin framing separates rendering and CSS
but provides no security boundary. Story source is public in the catalog.

## Consequences

The website and catalog can share React, assets and CSS without sharing site
builders. The website imports UI modules directly. Keep the story helpers
out of its production entry points. The adapter uses React peers. The engine
continues to work with neither React nor ReactDOM installed. Contributors use
Vite+ locally in this repository. The preview consumes Vite's public API.

Dynamic metadata needs explicit descriptors or a different generator. Use
browser-safe wrappers for router data and providers. The integration target
is Astro with React. Native Astro templates and Next.js server components
remain outside this contract. Next.js has no compatibility proof here.

The engine and initializer release workflows cover only those two packages.
Publish the two adapters separately before releasing an initializer that
resolves them from the registry. Until then, exercise local tarballs with
`pnpm verify:astro-react-install --keep`.
