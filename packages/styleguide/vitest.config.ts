import { resolve } from "node:path";
import { defineConfig } from "vite-plus";

// Package-scoped config: `pnpm --filter @takazudo/zudo-sg test`. The root
// vitest config also includes `packages/styleguide/src/**/__tests__/**`, so
// `pnpm test:unit` covers these suites too. No `@/` alias here on purpose —
// package code must not depend on the host alias (scripts/check-no-host-alias.mjs).
export default defineConfig({
  root: import.meta.dirname,
  oxc: {
    jsx: { runtime: "automatic", importSource: "@takazudo/zfb/zudo-react" },
  },
  resolve: {
    alias: {
      // zfb-only virtual module; the root vitest.config.ts carries the same alias.
      "virtual:zudo-sg-preview-token-panel": resolve(
        import.meta.dirname,
        "src/token-tweak/__tests__/stubs/virtual-preview-token-panel.ts",
      ),
      // zudo-doc-only virtual modules, sole importer `src/routes/_chrome.tsx`;
      // the root vitest.config.ts carries the same aliases.
      "virtual:zudo-doc-route-context": resolve(
        import.meta.dirname,
        "src/routes/__tests__/stubs/virtual-doc-route-context.ts",
      ),
      "virtual:zudo-doc-chrome-bindings": resolve(
        import.meta.dirname,
        "src/routes/__tests__/stubs/virtual-doc-chrome-bindings.ts",
      ),
      "virtual:zudo-sg-registry": resolve(
        import.meta.dirname,
        "src/routes/__tests__/stubs/virtual-sg-registry.ts",
      ),
      "virtual:zudo-sg-tokens": resolve(
        import.meta.dirname,
        "src/routes/__tests__/stubs/virtual-sg-tokens.ts",
      ),
      "virtual:zudo-sg-collections": resolve(
        import.meta.dirname,
        "src/routes/__tests__/stubs/virtual-sg-collections.ts",
      ),
    },
  },
  test: {
    include: ["src/**/__tests__/**/*.test.{ts,tsx}"],
    environment: "node",
    maxWorkers: 2,
  },
});
