#!/usr/bin/env node
// Read-only release-round helper. `status` reports the branch model (main-only
// until a develop branch exists) and open rounds; `plan` checks a frozen head
// and lists, per package, what a develop -> main integration would ship.
// It never writes refs, files or remote state.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { resolvePackage } from "../release/release-lib.mjs";
import { REPO_ROOT, isMain, parseArgs } from "./lib.mjs";

// Paths whose change means a package has something to ship (RELEASE.md step 2).
export const SHIP_PATHS = {
  engine: ["packages/styleguide/", ".github/workflows/publish-zudo-sg.yml", "scripts/release/"],
  "create-zudo-sg": [
    "packages/create-zudo-sg/",
    ".github/workflows/publish-create-zudo-sg.yml",
    "scripts/sync-create-zudo-sg-template.mjs",
    "scripts/verify-create-zudo-sg.mjs",
  ],
};

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function tryGit(cwd, args) {
  try {
    return git(cwd, args);
  } catch {
    return null;
  }
}

export function resolveRef(cwd, ref) {
  return tryGit(cwd, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
}

export function listRefs(cwd, pattern) {
  const out = tryGit(cwd, ["for-each-ref", "--format=%(refname:short)", pattern]);
  return out ? out.split("\n").filter(Boolean) : [];
}

export function classify(files, packages = Object.keys(SHIP_PATHS)) {
  const result = {};
  for (const key of packages) {
    const roots = SHIP_PATHS[key];
    const hits = files.filter((f) => roots.some((r) => (r.endsWith("/") ? f.startsWith(r) : f === r)));
    result[key] = { ships: hits.length > 0, files: hits };
  }
  return result;
}

export function status({ cwd = REPO_ROOT, remote = "origin", base = "main", head = "develop" } = {}) {
  const baseRef = `${remote}/${base}`;
  const headRef = `${remote}/${head}`;
  const baseSha = resolveRef(cwd, baseRef);
  const headSha = resolveRef(cwd, headRef);
  const releaseBranches = listRefs(cwd, `refs/remotes/${remote}/release/`);
  return {
    model: headSha ? "develop-rounds" : "main-only",
    base: { ref: baseRef, sha: baseSha },
    head: { ref: headRef, sha: headSha },
    releaseBranches,
  };
}

export function plan({ cwd = REPO_ROOT, base, head, expectHead, packages }) {
  const baseSha = resolveRef(cwd, base);
  if (!baseSha) return { ok: false, reason: `base ${base} not found` };
  const headSha = resolveRef(cwd, head);
  if (!headSha) return { ok: false, reason: `head ${head} not found: main-only model, no round to plan` };
  if (!expectHead) return { ok: false, reason: "--expect-head <sha> is required: a round freezes a reviewed head" };
  if (!/^[0-9a-f]{40}$/.test(expectHead)) {
    return { ok: false, reason: "--expect-head must be the full 40-character SHA that was reviewed, not a ref name" };
  }
  const expected = resolveRef(cwd, expectHead);
  if (expected !== headSha) {
    return { ok: false, reason: `stale head: ${head} is ${headSha}, reviewed head was ${expectHead}` };
  }
  const mergeBase = tryGit(cwd, ["merge-base", baseSha, headSha]);
  if (!mergeBase) return { ok: false, reason: `${base} and ${head} share no history` };
  const files = (tryGit(cwd, ["diff", "--name-only", "--no-renames", `${mergeBase}..${headSha}`]) ?? "").split("\n").filter(Boolean);
  const commits = Number(tryGit(cwd, ["rev-list", "--count", `${baseSha}..${headSha}`]) ?? 0);
  return {
    ok: true,
    base: { ref: base, sha: baseSha },
    head: { ref: head, sha: headSha },
    mergeBase,
    commits,
    packages: classify(files, packages),
    integrate: `git merge --no-ff ${headSha}`,
  };
}

if (isMain(import.meta.url)) {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const cmd = positional[0] ?? "status";
  const cwd = flags.cwd ? path.resolve(flags.cwd) : REPO_ROOT;
  const remote = flags.remote ?? "origin";
  let out;
  if (cmd === "status") {
    out = status({ cwd, remote, base: flags.base ?? "main", head: flags.head ?? "develop" });
  } else if (cmd === "plan") {
    const packages = flags.package ? [resolvePackage(flags.package).key] : undefined;
    out = plan({
      cwd,
      base: flags.base ?? `${remote}/main`,
      head: flags.head ?? `${remote}/develop`,
      expectHead: typeof flags["expect-head"] === "string" ? flags["expect-head"] : undefined,
      packages,
    });
  } else {
    console.error(`usage: round.mjs status | plan --expect-head <sha> [--package <key>] [--base <ref>] [--head <ref>]`);
    process.exit(2);
  }
  console.log(JSON.stringify(out, null, 2));
  if (out.ok === false) process.exitCode = 1;
}
