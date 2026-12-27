import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

// Only report known vocabulary. Arbitrary routes, plugin output, paths and
// command lines can contain consumer data and must not enter timeout reports.
const phases = new Set([
  "config-load",
  "plugin-host-spawn",
  "plugin-setup",
  "plugin-pre-build",
  "content-snapshot",
  "vendor-extraction-and-bundler-input",
  "render-bundle",
  "v8-paths-eval",
  "production-assets",
  "css",
  "v8-boot-and-render",
  "html-post-processing",
  "plugin-post-build",
]);
const routes = new Set([
  "/404",
  "/robots.txt",
  "/docs/[[...slug]]",
  "/components",
  "/components/[slug]",
  "/components/preview",
  "/tokens",
]);

/** Bound the foreign zfb build independently of the CI job and workspace build. */
export function runStarterBuild(
  cwd,
  {
    timeoutMs = 240_000,
    graceMs = 2_000,
    command = join(cwd, "node_modules/.bin/zfb"),
    args = ["build", "--timing"],
    report = console.log,
    signals = process,
  } = {},
) {
  // pnpm can create additional process groups. Start the installed CLI shim
  // directly in its own group so cancellation reaches the native builder too.
  if (process.platform === "win32")
    throw new Error("The packed build probe requires POSIX process groups.");
  const start = performance.now();
  const elapsed = () => Math.round(performance.now() - start);
  let phase = "starting";
  let route = "none";
  let diagnostic;
  let unregistered = false;
  const summary = () =>
    [
      "[starter build]",
      "elapsed_ms=" + elapsed(),
      "phase=" + phase,
      "last_route=" + route,
      "diagnostic=" + (diagnostic ?? "none"),
      "index_html=" + existsSync(join(cwd, "dist/index.html")),
      "lock_file=" + existsSync(join(cwd, ".zfb-build/build.lock")),
    ].join(" ");

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      detached: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, CI: process.env.CI ?? "true", NO_COLOR: "1", ZFB_BUILD_TIMING: "1" },
    });
    report(summary() + " budget_ms=" + timeoutMs);
    for (const stream of [child.stdout, child.stderr]) {
      createInterface({ input: stream }).on("line", (line) => {
        diagnostic ??= /\berror: (Z[A-Z]\d{3})\b/u.exec(line)?.[1];
        if (/waiting.*build\.lock/iu.test(line)) phase = "waiting-for-lock";
        if (line.includes("has no matching registry entry")) unregistered = true;
        const stage = /^\[zfb-build-timing\] phase=(\S+) event=start$/u.exec(line)?.[1];
        const pattern = /^info package route `([^`]+)`/u.exec(line)?.[1];
        if (routes.has(pattern)) route = pattern;
        if (phases.has(stage)) {
          phase = stage;
          report(summary());
        }
      });
    }

    let failure;
    let escalation;
    let finished = false;
    const heartbeat = setInterval(() => report(summary()), 30_000);
    const deadline = setTimeout(() => stop("timeout", "SIGTERM"), timeoutMs);
    const handlers = new Map();
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
      const handler = () => stop("interrupted " + signal, signal);
      handlers.set(signal, handler);
      signals.on(signal, handler);
    }

    function group(signal) {
      if (!child.pid) return false;
      try {
        process.kill(-child.pid, signal);
        return true;
      } catch (error) {
        if (error.code !== "ESRCH") failure = new Error(summary() + " cleanup failed");
        return false;
      }
    }

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      clearInterval(heartbeat);
      clearTimeout(escalation);
      for (const [signal, handler] of handlers) signals.off(signal, handler);
      if (failure) reject(failure);
      else {
        report(summary() + " completed");
        resolve();
      }
    }

    function stop(reason, signal) {
      if (failure) return;
      failure = new Error(summary() + " " + reason);
      // Keep the failure even if a signal handler exits zero. A grandchild
      // can hold a pipe open, or survive after both pipes have closed.
      group(signal);
      escalation = setTimeout(() => {
        group("SIGKILL");
        child.stdout.destroy();
        child.stderr.destroy();
        finish();
      }, graceMs);
    }

    child.once("error", () => stop("could not start", "SIGTERM"));
    child.once("exit", (code, signal) => {
      if (code !== 0) stop(signal ? "signal " + signal : "exit " + code, "SIGTERM");
      else if (group(0)) stop("left running descendants", "SIGTERM");
    });
    child.once("close", () => {
      if (escalation && group(0)) return;
      if (unregistered && !failure) failure = new Error(summary() + " unregistered island marker");
      finish();
    });
  });
}
