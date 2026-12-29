import { setTimeout as delay } from "node:timers/promises";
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

async function checkDevRoutes(port, signal) {
  for (const route of ["/components", "/components/preview"]) {
    while (!signal.aborted) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}${route}`, { signal });
        await response.body?.cancel();
        if (response.ok) break;
      } catch {
        // The dev server may still be starting.
      }
      await delay(500, undefined, { signal });
    }
  }
}

/** Bound each foreign CLI separately from the CI job and workspace build. */
export function runStarterProbe(
  cwd,
  {
    devPort,
    timeoutMs = devPort ? 300_000 : 240_000,
    graceMs = 2_000,
    command = join(cwd, "node_modules/.bin/zfb"),
    args = devPort ? ["dev", "--port", String(devPort)] : ["build", "--timing"],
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
      devPort ? "[starter dev]" : "[starter build]",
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

    const controller = new AbortController();
    let served = false;
    let failure;
    let escalation;
    let closed = false;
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
      controller.abort();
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
      if (finished) return;
      if (reason) failure ??= new Error(summary() + " " + reason);
      if (escalation) return;
      controller.abort();
      // Keep the failure even if a signal handler exits zero. A grandchild
      // can hold a pipe open, or survive after both pipes have closed.
      // The CLI forwards SIGINT to its native server. Let it reap that
      // child on a normal shutdown. Failures still signal the entire group.
      if (reason) group(signal);
      else child.kill(signal);
      escalation = setTimeout(() => {
        // The leader may have closed before its descendants. Recheck the
        // group before escalating, and never count a forced shutdown as OK.
        if (group("SIGKILL")) failure ??= new Error(summary() + " forced shutdown");
        if (closed) return finish();
        child.stdout.destroy();
        child.stderr.destroy();
        // Normally close follows SIGKILL. Keep a finite failure path if
        // the OS never confirms that the child was reaped.
        escalation = setTimeout(() => {
          failure ??= new Error(summary() + " child did not close");
          finish();
        }, graceMs);
      }, graceMs);
    }

    if (devPort) {
      checkDevRoutes(devPort, controller.signal).then(
        () => {
          if (controller.signal.aborted) return;
          served = true;
          stop(null, "SIGINT");
        },
        () => stop("dev check failed", "SIGTERM"),
      );
    }

    child.once("error", () => stop("could not start", "SIGTERM"));
    child.once("exit", (code, signal) => {
      if (devPort && !served) stop("exited before serving both routes", "SIGTERM");
      else if (code !== 0 && !(served && signal === "SIGINT")) {
        stop(signal ? "signal " + signal : "exit " + code, "SIGTERM");
      } else if (!served && group(0)) stop("left running descendants", "SIGTERM");
    });
    child.once("close", () => {
      closed = true;
      if (escalation && group(0)) return;
      if (unregistered && !failure) failure = new Error(summary() + " unregistered island marker");
      finish();
    });
  });
}
