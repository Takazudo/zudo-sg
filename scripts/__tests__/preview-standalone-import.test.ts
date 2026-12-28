import { execFileSync } from "node:child_process";
import { expect, it } from "vitest";

// test:unit builds the engine first. A fresh Node loader exercises the real
// package export without Vitest's virtual-module aliases or a zfb plugin.
it("loads the public preview components in standalone Node ESM", () => {
  const result = execFileSync(process.execPath, ["--input-type=module", "--eval", `
    import { DetailWorkbench, PreviewApp, VariantFrame } from "@takazudo/zudo-sg/preview";
    console.log([DetailWorkbench, PreviewApp, VariantFrame].map(value => typeof value).join(" "));
  `], { encoding: "utf8" });
  expect(result.trim()).toBe("function function function");
});
