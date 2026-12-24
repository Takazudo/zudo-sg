// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runZudoSgCli } from "../bin.js";
import { parseArgs } from "../scaffold/new-component.js";

let sandbox: string;
let out: string[];
let err: string[];

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), "zudo-sg-bin-"));
  out = [];
  err = [];
  vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => void out.push(args.join(" ")));
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => void err.push(args.join(" ")));
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(sandbox, { recursive: true, force: true });
});

function writeConfig(source: string): void {
  writeFileSync(join(sandbox, "zudo-sg.config.mjs"), source);
}

describe("runZudoSgCli", () => {
  it.each(["--help", "-h", "help"])("prints usage to stdout and exits 0 for %s", async (flag) => {
    expect(await runZudoSgCli([flag], sandbox)).toBe(0);
    expect(out.join("\n")).toContain("Usage: zudo-sg <command>");
    expect(err).toEqual([]);
  });

  it("prints the package version for --version", async () => {
    const pkg = JSON.parse(readFileSync(new URL("../../../package.json", import.meta.url), "utf8")) as { version: string };
    expect(await runZudoSgCli(["--version"], sandbox)).toBe(0);
    expect(out).toEqual([pkg.version]);
  });

  it("prints usage to stderr and exits 1 without a command", async () => {
    expect(await runZudoSgCli([], sandbox)).toBe(1);
    expect(err.join("\n")).toContain("Usage: zudo-sg <command>");
  });

  it("rejects an unknown command", async () => {
    expect(await runZudoSgCli(["gen-regsitry"], sandbox)).toBe(1);
    expect(err.join("\n")).toContain('unknown command "gen-regsitry"');
  });

  it("rejects a mistyped flag instead of running in write mode", async () => {
    expect(await runZudoSgCli(["gen-registry", "--chek"], sandbox)).toBe(1);
    expect(err.join("\n")).toContain('unexpected argument "--chek"');
  });

  it("names the missing config file without a stack trace", async () => {
    expect(await runZudoSgCli(["gen-registry"], sandbox)).toBe(1);
    const message = err.join("\n");
    expect(message).toContain("zudo-sg.config.mjs not found");
    expect(message).not.toMatch(/\n\s+at /);
  });

  it("lists invalid config fields", async () => {
    writeConfig("export default {};\n");
    expect(await runZudoSgCli(["gen-registry"], sandbox)).toBe(1);
    const message = err.join("\n");
    expect(message).toContain("Invalid zudo-sg.config.mjs");
    expect(message).toContain("componentsRoots must be an array");
    expect(message).toContain("registryOut must be a non-empty string");
  });

  it("rejects a config without a default export", async () => {
    writeConfig("export const config = {};\n");
    expect(await runZudoSgCli(["gen-registry"], sandbox)).toBe(1);
    expect(err.join("\n")).toContain("must have a default export");
  });

  it("reports an unexpected failure as one line prefixed with zudo-sg", async () => {
    mkdirSync(join(sandbox, "ui"));
    writeConfig(
      'export default { componentsRoots: [{ dir: "ui", importBase: "ui" }], registryOut: "reg.ts", categoryOrder: [], barrelIndex: null, previewStyles: "p.css" };\n',
    );
    expect(await runZudoSgCli(["gen-registry"], sandbox)).toBe(1);
    expect(err).toHaveLength(1);
    expect(err[0]).toMatch(/^zudo-sg: No \*\.stories\.tsx files found/);
  });

  it("rejects unknown new-component flags and prints usage naming zudo-sg", async () => {
    writeConfig(
      'export default { componentsRoots: [{ dir: "ui", importBase: "ui" }], registryOut: "reg.ts", categoryOrder: [], barrelIndex: null, previewStyles: "p.css" };\n',
    );
    expect(await runZudoSgCli(["new-component", "demo-widget", "--category", "UI", "--bogus"], sandbox)).toBe(1);
    const message = err.join("\n");
    expect(message).toContain('unexpected argument "--bogus"');
    expect(message).toContain("Usage: zudo-sg new-component");
    expect(message).not.toContain("Declared categories: \n");
  });
});

describe("new-component parseArgs", () => {
  it("collects unknown flags and extra positionals", () => {
    expect(parseArgs(["a", "b", "--category", "UI", "--nested", "-x", "--what"])).toEqual({
      name: "a",
      category: "UI",
      skipBarrel: false,
      nested: true,
      unknown: ["-x", "--what", "b"],
    });
  });
});
