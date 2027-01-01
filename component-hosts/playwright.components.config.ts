import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: process.cwd(),
  forbidOnly: true,
  testMatch: "cases.component.ts",
  use: { baseURL: process.env.SG_COMPONENT_BASE },
  reporter: [["list"], ["@takazudo/zudo-sg/testing/reporter"]],
});
