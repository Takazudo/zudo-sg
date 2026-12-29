// @vitest-environment node
import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runStarterProbe } from "../lib/starter-build.mjs";
import { freePort, verifyStarterBuild } from "../verify-create-zudo-sg.mjs";

describe.skipIf(process.platform === "win32")("packed starter verification", () => {
  let host: string;
  beforeEach(async () => {
    host = await mkdtemp(join(tmpdir(), "starter-verification-"));
    await mkdir(join(host, "node_modules/.bin"), { recursive: true });
  });
  afterEach(async () => {
    await rm(host, { recursive: true, force: true });
  });

  it.each([
    ["default SIGINT disposition", null, null],
    ["clean exit", "process.exit(0)", null],
    ["crash on shutdown", "process.exit(9)", /exit 9/u],
    ["ignores shutdown", "void 0", /forced/u],
  ] as const)("checks the real dev child after both responses — %s", async (_, action, failure) => {
    const devPort = await freePort();
    const lines: string[] = [];
    const source = `
      const { appendFileSync, writeFileSync } = require("node:fs");
      ${action ? `process.on("SIGINT", () => { ${action} });` : ""}
      writeFileSync("pid", String(process.pid));
      require("node:http").createServer((req, res) => {
        appendFileSync("routes", req.url + "\\n");
        res.end("ok");
      }).listen(${devPort}, "127.0.0.1");
    `;
    const result = runStarterProbe(host, {
      devPort,
      command: process.execPath,
      args: ["-e", source],
      graceMs: 250,
      timeoutMs: 3500,
      report: (line: string) => lines.push(line),
    });
    if (failure) await expect(result).rejects.toThrow(failure);
    else await result;
    expect(lines.some((line) => line.endsWith(" completed"))).toBe(!failure);
    // Check synchronously so the child cannot finish between settlement and the assertion.
    const pid = Number(readFileSync(join(host, "pid"), "utf8"));
    expect(() => process.kill(pid, 0)).toThrow(/ESRCH/u);
    expect(await readFile(join(host, "routes"), "utf8")).toBe("/components\n/components/preview\n");
  });

  async function installCli(source: string) {
    await writeFile(join(host, "node_modules/.bin/zfb"), "#!/usr/bin/env node\n" + source, {
      mode: 0o755,
    });
  }

  function build(base: string, directory = false) {
    return installCli(`
      const { mkdirSync, writeFileSync } = require("node:fs");
      const { dirname } = require("node:path");
      const asset = "dist/_zudo-sg/preview.css";
      mkdirSync(dirname(asset), { recursive: true });
      if (${directory}) mkdirSync(asset);
      else writeFileSync(asset, "body { color: black }");
      for (const file of ["index.html", "docs/getting-started/index.html", "components/index.html",
        "components/button/index.html", "components/preview/index.html", "tokens/index.html", "404.html"]) {
        mkdirSync(dirname("dist/" + file), { recursive: true });
        writeFileSync("dist/" + file, '<!doctype html><html data-sg-preview-doc><head>' +
          '<link rel="stylesheet" href="${base}_zudo-sg/preview.css"></head><body>' +
          '<iframe src="${base}components/preview?slug=button"></iframe></body></html>');
      }
    `);
  }

  describe.each(["/", "/reference/"])("output under %s", (base) => {
    it("accepts fresh HTML and regular assets", async () => {
      await build(base);
      await verifyStarterBuild(host, base);
    });

    it("rejects a successful no-op CLI in a fresh host", async () => {
      await installCli("process.exit(0)");
      await expect(verifyStarterBuild(host, base)).rejects.toThrow(/ENOENT/u);
    });

    it("does not accept an earlier valid dist with a no-op CLI", async () => {
      await build(base);
      await verifyStarterBuild(host, base);
      await installCli("process.exit(0)");
      await expect(verifyStarterBuild(host, base)).rejects.toThrow(/existing dist/u);
    });

    it("rejects a directory in place of a stylesheet", async () => {
      await build(base, true);
      await expect(verifyStarterBuild(host, base)).rejects.toThrow(/asset/u);
    });
  });
});
