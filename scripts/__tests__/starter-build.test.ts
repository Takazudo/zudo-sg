// @vitest-environment node
import { EventEmitter } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { runStarterProbe } from "../lib/starter-build.mjs";

function run(source: string, options = {}) {
  return runStarterProbe(process.cwd(), {
    command: process.execPath,
    args: ["-e", source],
    timeoutMs: 3_000,
    graceMs: 150,
    report: () => {},
    ...options,
  });
}

describe.skipIf(process.platform === "win32")("packed starter build", () => {
  it("reports known phases and keeps the island guard across split writes", async () => {
    const lines: string[] = [];
    await run('console.error("[zfb-build-timing] phase=render-bundle event=start")', {
      report: (line: string) => lines.push(line),
    });
    expect(lines.at(-1)).toContain("phase=render-bundle");
    expect(lines.at(-1)).toContain("completed");
    await expect(
      run(
        'process.stdout.write("has no matching "); setImmediate(() => console.log("registry entry"))',
      ),
    ).rejects.toThrow("unregistered island marker");
  });

  it("rejects a crash, a signal and a missing executable", async () => {
    await expect(run("process.exit(9)")).rejects.toThrow("exit 9");
    await expect(run('process.kill(process.pid, "SIGTERM")')).rejects.toThrow("signal SIGTERM");
    await expect(run("", { command: "./nonexistent-starter-test" })).rejects.toThrow(
      "could not start",
    );
  });

  it("rejects a dev server that exits zero before answering", async () => {
    await expect(run("process.exit(0)", { devPort: 1 })).rejects.toThrow("exited before serving");
  });

  it("does not turn an interrupt into success when the child traps it", async () => {
    const signals = new EventEmitter();
    await expect(
      run(
        `process.on("SIGINT", () => process.exit(0));
         console.log("[zfb-build-timing] phase=css event=start");
         setInterval(() => {}, 1000);`,
        {
          signals,
          report(line: string) {
            if (line.includes("phase=css")) signals.emit("SIGINT");
          },
        },
      ),
    ).rejects.toThrow("interrupted SIGINT");
    expect(signals.eventNames()).toEqual([]);
  });

  it("bounds a stall, sanitizes progress and stops a resistant descendant", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "starter-test-"));
    const beat = join(cwd, "heartbeat");
    const lines: string[] = [];
    try {
      const source = `
        process.on("SIGTERM", () => process.exit(0));
        console.log("info package route \`/tokens\` → secret");
        console.error("[zfb-build-timing] phase=render-bundle event=start");
        console.error("[zfb-build-timing] phase=secret event=start");
        console.error("secret " + process.cwd());
        require("node:child_process").spawn(process.execPath, ["-e",
          'process.on("SIGTERM", () => {}); setInterval(() => require("node:fs").appendFileSync("heartbeat", "."), 20)'
        ], {stdio: "ignore"});
        setInterval(() => {}, 1000);
      `;
      await expect(
        runStarterProbe(cwd, {
          command: process.execPath,
          args: ["-e", source],
          timeoutMs: 1_000,
          graceMs: 150,
          report: (line: string) => lines.push(line),
        }).catch((error: Error) => {
          lines.push(error.message);
          throw error;
        }),
      ).rejects.toThrow(/phase=render-bundle last_route=\/tokens .*timeout/u);
      expect(lines.join("\n")).not.toContain("secret");
      expect(lines.join("\n")).not.toContain(cwd);
      const stopped = await readFile(beat, "utf8");
      expect(stopped.length).toBeGreaterThan(0);
      await delay(120);
      expect(await readFile(beat, "utf8")).toBe(stopped);
      await run("process.exit(0)");
    } finally {
      await rm(cwd, { recursive: true, force: true });
    }
  });
});
