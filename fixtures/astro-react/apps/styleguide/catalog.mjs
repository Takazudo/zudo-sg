import { buildCatalog, devCatalog, generateCatalog } from "@takazudo/zudo-sg-vite";

const commands = { build: buildCatalog, dev: devCatalog, generate: generateCatalog };
await commands[process.argv[2]]({
  root: "../..",
  stories: "packages/ui/src/**/*.stories.tsx",
  styles: ["packages/ui/src/tokens.css", "apps/styleguide/src/styles/runtime.css"],
  base: process.env.ZUDO_SG_BASE ?? "/",
  port: Number(process.env.ZUDO_SG_PORT ?? 0),
});
