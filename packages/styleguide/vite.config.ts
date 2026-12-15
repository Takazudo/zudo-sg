import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: [
      "src/**/*.ts",
      "src/**/*.tsx",
      "!src/**/__tests__/**",
      "!src/**/*.test.ts",
      "!src/**/*.test.tsx",
      "!src/**/*.d.ts",
      "!src/routes/**",
    ],
    // zfb scans each island module for its own top-level "use client".
    unbundle: true,
    root: "src",
    target: "es2022",
    fixedExtension: false,
    // check:package-shape enforces this per module against the actual output.
    checks: { moduleLevelDirective: false },
    dts: false,
    // zfb resolves these at host build time, after route sources are copied.
    deps: { neverBundle: [/^virtual:/, /^\.\.\/routes-src\//] },
    // Watch builds must leave the separate tsc pass's declarations intact.
    clean: !process.argv.some((arg) => arg === "--watch" || arg === "-w"),
    onSuccess:
      "node scripts/copy-routes-src.mjs && node scripts/copy-virtual-modules.mjs && node scripts/emit-islands-dts.mjs && node scripts/gen-wind-manifest.mjs",
  },
});
