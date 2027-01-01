import { defineConfig } from "@playwright/test";
import { createStaticPreviewServer, resolveE2EHost } from "./scripts/lib/playwright-e2e-server.mjs";

const host = resolveE2EHost();
const server = createStaticPreviewServer({
  entry: "root",
  projectRoot: import.meta.dirname,
  host,
  distPath: "dist",
  buildCommand: "pnpm build",
  command: `pnpm exec zfb preview${host === "localhost" ? "" : " --host " + host} --port {port}`,
  urlPath: "/",
  timeout: 60_000,
});

export default defineConfig({
  testDir: "./component-tests",
  forbidOnly: true,
  testMatch: "*.component.ts",
  outputDir: "component-results",
  use: { baseURL: server.origin },
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["@takazudo/zudo-sg/testing/reporter"]],
  webServer: server.webServer,
});
