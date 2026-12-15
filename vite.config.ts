import { defineConfig } from "vite-plus";

const ignorePatterns = [
  "**/dist/**",
  "**/.zfb*/**",
  "**/.zudo-doc/**",
  "**/public/**",
  "**/routes-src/**",
  "**/vendor/**",
  "**/*.generated.*",
  "**/sg-registry.ts",
  "**/token-manifest.ts",
  "**/virtual-modules.d.ts",
  "**/test-results/**",
  "**/playwright-report/**",
  "_temp-resource/**",
  "packages/create-zudo-sg/templates/**",
];

export default defineConfig({
  lint: { ignorePatterns },
  fmt: { ignorePatterns, printWidth: 100 },
});
