// Contract tests for scripts/agent-workflows. Run: node --test scripts/agent-workflows/contract.test.mjs
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, test } from "node:test";
import { checkCandidateFreshness, nextStage } from "../release/release-lib.mjs";
import { runChecks } from "./check.mjs";
import { ageExcluded, buildPlan, fixtureRegistry, satisfies } from "./deps.mjs";
import { diffGenerated, generate } from "./generate.mjs";
import { INSTRUCTION_SCOPES } from "./manifest.mjs";
import { REPO_ROOT } from "./lib.mjs";
import { plan as roundPlan, status as roundStatus } from "./round.mjs";

const HERE = path.join(REPO_ROOT, "scripts/agent-workflows");
const temps = [];
after(() => temps.forEach((t) => rmSync(t, { recursive: true, force: true })));

function tempDir() {
  const dir = mkdtempSync(path.join(tmpdir(), "agent-workflows-"));
  temps.push(dir);
  return dir;
}

// A copy of only the files the checker reads.
function checkerCopy() {
  const root = tempDir();
  const paths = [".agents", ".claude", ".grok", ".github/workflows", "docs/agent-workflows.md"];
  for (const scope of INSTRUCTION_SCOPES) {
    for (const f of ["AGENTS.md", "CLAUDE.md"]) paths.push(scope === "." ? f : `${scope}/${f}`);
  }
  for (const p of paths) cpSync(path.join(REPO_ROOT, p), path.join(root, p), { recursive: true });
  return root;
}

function treeHash(root, files) {
  const h = createHash("sha256");
  for (const f of files) h.update(f).update(readFileSync(path.join(root, f)));
  return h.digest("hex");
}

function run(script, args, opts = {}) {
  return spawnSync(process.execPath, [path.join(HERE, script), ...args], { encoding: "utf8", ...opts });
}

describe("entries", () => {
  test("the repository passes every check", () => {
    assert.deepEqual(runChecks(REPO_ROOT), []);
  });

  test("regenerating twice writes nothing the second time", () => {
    const root = checkerCopy();
    rmSync(path.join(root, ".grok"), { recursive: true });
    assert.ok(generate(root).length > 0);
    assert.deepEqual(generate(root), []);
    assert.deepEqual(diffGenerated(root), []);
    assert.deepEqual(runChecks(root), []);
  });

  test("works without HOME", () => {
    const env = { ...process.env };
    delete env.HOME;
    delete env.USERPROFILE;
    const check = run("check.mjs", [], { env });
    assert.equal(check.status, 0, check.stderr);
    const gen = run("generate.mjs", ["--check"], { env });
    assert.equal(gen.status, 0, gen.stderr);
  });

  test("a hand-edited or stale generated entry is reported and repaired", () => {
    const root = checkerCopy();
    const wrapper = path.join(root, ".claude/skills/l-release/SKILL.md");
    writeFileSync(wrapper, `${readFileSync(wrapper, "utf8")}\nextra\n`);
    const stale = path.join(root, ".grok/skills/old-entry");
    mkdirSync(stale, { recursive: true });
    writeFileSync(path.join(stale, "SKILL.md"), readFileSync(path.join(root, ".grok/skills/l-release/SKILL.md")));
    const problems = diffGenerated(root);
    assert.ok(problems.some((p) => p.includes("out of date: .claude/skills/l-release")));
    assert.ok(problems.some((p) => p.includes("stale generated entry: .grok/skills/old-entry")));
    generate(root);
    assert.deepEqual(diffGenerated(root), []);
  });

  test("runs its checks when started through a symlink or a path with a space", () => {
    const dir = path.join(tempDir(), "with space");
    mkdirSync(dir);
    symlinkSync(HERE, path.join(dir, "linked"));
    const broken = checkerCopy();
    writeFileSync(path.join(broken, "doc/CLAUDE.md"), "# doc\n");
    const res = spawnSync(process.execPath, [path.join(dir, "linked/check.mjs"), "--root", broken], { encoding: "utf8" });
    assert.equal(res.status, 1, "a silent exit 0 would skip every check");
    assert.match(res.stderr, /doc\/CLAUDE\.md must start/);
  });

  test("generation refuses to write through a linked skill directory", () => {
    const root = checkerCopy();
    const canonical = path.join(root, ".agents/skills/l-release/SKILL.md");
    const before = readFileSync(canonical, "utf8");
    rmSync(path.join(root, ".claude/skills/l-release"), { recursive: true });
    symlinkSync(path.join(root, ".agents/skills/l-release"), path.join(root, ".claude/skills/l-release"));
    assert.throws(() => generate(root), /symlinks/);
    assert.equal(readFileSync(canonical, "utf8"), before);
    assert.ok(runChecks(root).some((p) => p.includes("must not be a symlink")));
  });

  test("ignored worktree copies are not instruction scopes", () => {
    const root = checkerCopy();
    execFileSync("git", ["init", "-q"], { cwd: root });
    writeFileSync(path.join(root, ".gitignore"), "worktrees/\n");
    mkdirSync(path.join(root, "worktrees/feat"), { recursive: true });
    writeFileSync(path.join(root, "worktrees/feat/CLAUDE.md"), "@AGENTS.md\n");
    assert.deepEqual(runChecks(root), []);
    mkdirSync(path.join(root, "newscope"));
    writeFileSync(path.join(root, "newscope/CLAUDE.md"), "@AGENTS.md\n");
    assert.ok(runChecks(root).some((p) => p.includes("newscope/CLAUDE.md is not a maintained scope")));
  });

  test("a CLAUDE.md without the AGENTS.md import fails", () => {
    const root = checkerCopy();
    writeFileSync(path.join(root, "doc/CLAUDE.md"), "# doc\n");
    assert.ok(runChecks(root).some((p) => p.includes("doc/CLAUDE.md must start")));
  });

  test("an unlisted canonical skill or alias target fails", () => {
    const root = checkerCopy();
    mkdirSync(path.join(root, ".agents/skills/extra"));
    writeFileSync(path.join(root, ".agents/skills/extra/SKILL.md"), "---\nname: extra\n---\n");
    assert.ok(runChecks(root).some((p) => p.includes(".agents/skills/extra is not listed")));
  });
});

describe("develop checks never deliver", () => {
  test("PR Checks and Preview Deploy must include develop", () => {
    const root = checkerCopy();
    const file = path.join(root, ".github/workflows/pr-checks.yml");
    writeFileSync(file, readFileSync(file, "utf8").replace("      - develop\n", ""));
    assert.ok(runChecks(root).some((p) => p.startsWith("pr-checks.yml")));
  });

  test("a develop trigger on production, release or publish workflows fails", () => {
    for (const [name, needle] of [
      ["main-deploy.yml", "p"],
      ["publish-zudo-sg.yml", "p"],
      ["release.yml", "r"],
    ]) {
      const root = checkerCopy();
      const file = path.join(root, `.github/workflows/${name}`);
      const text = readFileSync(file, "utf8");
      const patched =
        name === "main-deploy.yml"
          ? text.replace("      - main\n", "      - main\n      - develop\n")
          : text.replace(/^on:\n/m, "on:\n  push:\n    branches:\n      - develop\n");
      assert.notEqual(patched, text, needle);
      writeFileSync(file, patched);
      assert.ok(runChecks(root).some((p) => p.startsWith(name)), name);
    }
  });
});

describe("release rounds", () => {
  function repo() {
    const dir = tempDir();
    const g = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
    g("init", "-q", "-b", "main");
    g("config", "user.email", "test@example.invalid");
    g("config", "user.name", "test");
    const commit = (file, msg) => {
      mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      writeFileSync(path.join(dir, file), msg);
      g("add", ".");
      g("commit", "-q", "-m", msg);
      return g("rev-parse", "HEAD");
    };
    commit("README.md", "init");
    g("checkout", "-q", "-b", "develop");
    return { dir, g, commit };
  }

  test("main-only until develop exists", () => {
    const { dir } = repo();
    const s = roundStatus({ cwd: dir, remote: "nowhere" });
    assert.equal(s.model, "main-only");
    assert.equal(roundPlan({ cwd: dir, base: "main", head: "nowhere/develop", expectHead: "HEAD" }).ok, false);
  });

  test("a moved develop head is refused", () => {
    const { dir, commit } = repo();
    const reviewed = commit("packages/create-zudo-sg/a.txt", "one");
    commit("packages/create-zudo-sg/b.txt", "two");
    const result = roundPlan({ cwd: dir, base: "main", head: "develop", expectHead: reviewed });
    assert.equal(result.ok, false);
    assert.match(result.reason, /stale head/);
    assert.equal(roundPlan({ cwd: dir, base: "main", head: "develop" }).ok, false, "head is required");
  });

  test("a ref name is not a reviewed head, and moves out of a package count", () => {
    const { dir, g, commit } = repo();
    commit("packages/styleguide/src/foo.ts", "engine file");
    g("checkout", "-q", "main");
    g("merge", "-q", "--ff-only", "develop");
    g("checkout", "-q", "develop");
    mkdirSync(path.join(dir, "scripts"), { recursive: true });
    g("mv", "packages/styleguide/src/foo.ts", "scripts/foo.ts");
    g("commit", "-q", "-m", "move out");
    const head = g("rev-parse", "HEAD");
    assert.match(roundPlan({ cwd: dir, base: "main", head: "develop", expectHead: "develop" }).reason, /40-character SHA/);
    const result = roundPlan({ cwd: dir, base: "main", head: "develop", expectHead: head });
    assert.equal(result.packages.engine.ships, true);
  });

  test("packages are judged separately and can be restricted to one", () => {
    const { dir, commit } = repo();
    const head = commit("packages/create-zudo-sg/a.txt", "initializer only");
    const both = roundPlan({ cwd: dir, base: "main", head: "develop", expectHead: head });
    assert.equal(both.ok, true);
    assert.equal(both.packages.engine.ships, false);
    assert.equal(both.packages["create-zudo-sg"].ships, true);
    assert.match(both.integrate, /^git merge --no-ff [0-9a-f]{40}$/);
    const one = roundPlan({ cwd: dir, base: "main", head: "develop", expectHead: head, packages: ["engine"] });
    assert.deepEqual(Object.keys(one.packages), ["engine"]);
  });

  test("a partial release resumes at the unfinished package stage only", () => {
    const sha = "a".repeat(40);
    const engine = nextStage({ version: "0.17.0", candidateSha: sha, manifestVersion: "0.17.0", onMain: true, tagSha: sha, registry: "found", identity: "match", release: true });
    const initializer = nextStage({ version: "0.4.0", candidateSha: sha, manifestVersion: "0.4.0", onMain: true, tagSha: sha, registry: "not-found", identity: null, release: false });
    const finalize = nextStage({ version: "0.4.0", candidateSha: sha, manifestVersion: "0.4.0", onMain: true, tagSha: sha, registry: "found", identity: "match", release: false });
    assert.equal(engine.stage, "done");
    assert.equal(initializer.stage, "publish");
    assert.equal(finalize.stage, "finalize");
    const moved = nextStage({ version: "0.4.0", candidateSha: "b".repeat(40), manifestVersion: "0.4.0", onMain: true, tagSha: sha, registry: "not-found" });
    assert.equal(moved.stage, "stop");
  });

  test("a superseded candidate is refused", () => {
    const superseded = checkCandidateFreshness({
      version: "0.17.0",
      sha: "a".repeat(40),
      newRelease: true,
      mainHead: "b".repeat(40),
      mainManifestVersion: "0.18.0",
    });
    assert.equal(superseded.errors.length, 1);
    const moved = checkCandidateFreshness({
      version: "0.17.0",
      sha: "a".repeat(40),
      newRelease: true,
      mainHead: "b".repeat(40),
      mainManifestVersion: "0.17.0",
      changedPackagePaths: ["packages/styleguide/src/index.ts"],
    });
    assert.equal(moved.errors.length, 1);
  });
});

describe("dependency plans", () => {
  const NOW = "2027-01-02T00:00:00.000Z";
  const old = "2026-12-01T00:00:00.000Z";
  const fresh = "2027-01-01T20:00:00.000Z";
  const packument = (versions, tags = {}) => ({
    versions: Object.fromEntries(Object.keys(versions).map((v) => [v, {}])),
    time: versions,
    "dist-tags": tags,
  });
  const REGISTRY = {
    "left-pad": packument({ "1.0.0": old, "1.1.0": old, "1.2.0": fresh, "2.0.0": old }),
    "pinned-lib": packument({ "3.0.0": old, "3.0.1": old }),
    "zero-lib": packument({ "0.4.0": old, "0.4.2": old, "0.5.0": old }),
    "aliased-real": packument({ "5.0.0": old, "5.0.3": old }),
    "cat-lib": packument({ "2.0.0": old, "2.0.4": old }),
    "tiny-lib": packument({ "0.0.3": old, "0.0.4": old }),
    "tilde-lib": packument({ "1.2.3": old, "1.2.5": old, "1.3.0": old }),
    "fresh-allowed": packument({ "1.0.0": old, "1.0.1": fresh }),
    "@takazudo/zfb": packument({ "10.2.0": old, "10.3.0": fresh, "11.0.0-next.1": fresh }, { latest: "10.3.0", next: "11.0.0-next.1" }),
    "@takazudo/zfb-md-wasm": packument({ "10.2.0": old, "10.2.1": fresh }, { latest: "10.2.1" }),
  };

  function workspace({ registry = REGISTRY } = {}) {
    const root = tempDir();
    writeFileSync(
      path.join(root, "pnpm-workspace.yaml"),
      [
        "packages:",
        '  - "."',
        '  - "packages/*"',
        "minimumReleaseAgeExclude:",
        "  - '@takazudo/*'",
        "  - fresh-allowed",
        "catalog:",
        "  cat-lib: ^2.0.0",
        "",
      ].join("\n"),
    );
    writeFileSync(
      path.join(root, "package.json"),
      `${JSON.stringify(
        {
          name: "root",
          dependencies: { "left-pad": "^1.0.0", "pinned-lib": "3.0.0", "zero-lib": "^0.4.0", "tiny-lib": "^0.0.3", "@takazudo/zfb": "10.2.0" },
          devDependencies: { aliased: "npm:aliased-real@^5.0.0", "cat-lib": "catalog:", "fresh-allowed": "~1.0.0", local: "workspace:*" },
        },
        null,
        2,
      )}\n`,
    );
    mkdirSync(path.join(root, "packages/p"), { recursive: true });
    writeFileSync(path.join(root, "packages/p/package.json"), `${JSON.stringify({ name: "p", peerDependencies: { "left-pad": "^1.0.0", "@takazudo/zfb": "^10.2.0" } }, null, 2)}\n`);
    const reg = path.join(root, "registry.json");
    writeFileSync(reg, JSON.stringify(registry));
    return { root, reg, files: ["package.json", "packages/p/package.json", "pnpm-workspace.yaml"] };
  }

  test("range helpers", () => {
    assert.ok(satisfies("1.4.0", "^1.0.0"));
    assert.ok(!satisfies("2.0.0", "^1.0.0"));
    assert.ok(!satisfies("0.5.0", "^0.4.0"));
    assert.ok(satisfies("1.0.5", ">=1.0.0 <2"));
    assert.ok(satisfies("19.2.0", ">= 18.0.0"));
    assert.ok(satisfies("1.5.0", "1.2.0 - 2.0.0"));
    assert.ok(!satisfies("2.0.1", "1.2.0 - 2.0.0"));
    assert.ok(!satisfies("10.3.0-next.1", "^10.2.0"));
    assert.ok(satisfies("10.3.0-next.1", "^10.2.0", { includePrerelease: true }));
    assert.ok(satisfies("1.2.5", "1"));
    assert.ok(satisfies("18.3.1", "^17 || 18"));
    assert.ok(satisfies("1.2.9", "1.2"));
    assert.ok(!satisfies("1.3.0", "1.2"));
    assert.ok(satisfies("1.5.0", "~1"));
    assert.ok(!satisfies("2.0.0", "~1"));
    assert.ok(satisfies("0.0.5", "^0.0"));
    assert.ok(!satisfies("0.1.0", "^0.0"));
    assert.ok(satisfies("0.9.0", "^0"));
    assert.ok(satisfies("2.5.0", "1.2.3 - 2"));
    assert.ok(!satisfies("3.0.0", "1.2.3 - 2"));
    assert.ok(satisfies("2.0.0", ">1"));
    assert.ok(!satisfies("1.9.0", ">1"));
    assert.ok(satisfies("1.9.9", "<=1"));
    assert.ok(satisfies("1.2.3-beta.2", ">=1.2.3-beta.1"));
    assert.ok(!satisfies("1.2.4-beta.1", ">=1.2.3"));
    assert.ok(ageExcluded("@takazudo/zfb", "1.0.0", ["@takazudo/*"]));
    assert.ok(ageExcluded("x", "1.0.0", ["x@1.0.0"]));
    assert.ok(!ageExcluded("x", "1.0.1", ["x@1.0.0"]));
  });

  test("a plan resolves once, respects the window, pins, aliases and catalogs, and writes nothing", async () => {
    const { root, reg, files } = workspace();
    const before = treeHash(root, files);
    const p = await buildPlan({ root, registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    const byName = Object.fromEntries(p.updates.map((u) => [u.name, u]));
    assert.equal(byName["left-pad"].to, "^1.1.0", "1.2.0 is younger than 24 hours");
    assert.equal(byName["zero-lib"].to, "^0.4.2", "0.x stays inside its minor");
    assert.equal(byName.aliased.to, "npm:aliased-real@^5.0.3");
    assert.equal(byName["cat-lib"].file, "pnpm-workspace.yaml");
    assert.equal(byName["fresh-allowed"].to, "~1.0.1", "excluded names skip the window");
    assert.ok(!byName["pinned-lib"], "exact pins are kept");
    assert.ok(!byName["tiny-lib"], "^0.0.x has no compatible bump");
    assert.ok(p.decisions.some((d) => d.name === "tiny-lib" && d.available === "0.0.4"));
    assert.ok(!byName["@takazudo/zfb"], "first-party packages belong to the zudo group");
    assert.ok(p.decisions.some((d) => d.name === "left-pad" && d.available === "2.0.0"));
    assert.deepEqual(p.errors, []);
    assert.equal(treeHash(root, files), before);
    const cli = run("deps.mjs", ["plan", "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(cli.status, 0, cli.stderr);
    assert.equal(treeHash(root, files), before);
  });

  test("the zudo group keeps each pin on its channel", async () => {
    const { root, reg } = workspace();
    const p = await buildPlan({ root, group: "zudo", registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    assert.deepEqual(
      p.updates.map((u) => [u.file, u.field, u.to]),
      [
        ["package.json", "dependencies", "10.3.0"],
        ["packages/p/package.json", "peerDependencies", "^10.3.0"],
      ],
      "the first-party peer floor follows the root pin",
    );
    const majorReg = path.join(root, "major.json");
    writeFileSync(
      majorReg,
      JSON.stringify({ ...REGISTRY, "@takazudo/zfb": packument({ "10.2.0": old, "11.0.0": old }, { latest: "11.0.0" }) }),
    );
    const major = await buildPlan({ root, group: "zudo", registry: fixtureRegistry(majorReg), now: Date.parse(NOW) });
    assert.deepEqual(major.updates, [], "neither the pin nor the peer floor moves a major");
    assert.ok(major.decisions.some((d) => d.name === "@takazudo/zfb" && d.available === "11.0.0"));
  });

  test("apply writes exactly the reviewed plan", async () => {
    const { root, reg } = workspace();
    const planFile = path.join(root, "plan.json");
    const out = run("deps.mjs", ["plan", "--json", "--root", root, "--registry-fixture", reg, "--now", NOW]);
    writeFileSync(planFile, out.stdout);
    const res = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
    assert.equal(pkg.dependencies["left-pad"], "^1.1.0");
    assert.equal(pkg.dependencies["pinned-lib"], "3.0.0");
    assert.equal(pkg.devDependencies.local, "workspace:*");
    const ws = readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
    assert.match(ws, /cat-lib: \^2\.0\.4\n$/, "the trailing newline is kept");
  });

  test("a plan limited to named packages applies as reviewed", async () => {
    const { root, reg } = workspace();
    const planFile = path.join(root, "plan.json");
    writeFileSync(planFile, run("deps.mjs", ["plan", "--json", "left-pad", "--root", root, "--registry-fixture", reg, "--now", NOW]).stdout);
    assert.equal(JSON.parse(readFileSync(planFile, "utf8")).updates.length, 1);
    const res = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(res.status, 0, res.stderr);
    const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
    assert.equal(pkg.dependencies["left-pad"], "^1.1.0");
    assert.equal(pkg.dependencies["zero-lib"], "^0.4.0");
  });

  test("a fixture uses its own age exclusions and moves version-pinned ones with a first-party bump", async () => {
    const { root, reg } = workspace();
    mkdirSync(path.join(root, "fixtures/engine-host"), { recursive: true });
    writeFileSync(
      path.join(root, "fixtures/engine-host/package.json"),
      `${JSON.stringify({ name: "f", dependencies: { "fresh-allowed": "~1.0.0", "@takazudo/zfb": "10.2.0", "@takazudo/zfb-md-wasm": "10.2.0" } }, null, 2)}\n`,
    );
    writeFileSync(
      path.join(root, "fixtures/engine-host/pnpm-workspace.yaml"),
      "minimumReleaseAgeExclude:\n  - '@takazudo/zfb-linux-x64-gnu@10.2.0'\n  - '@takazudo/zfb-md-wasm@10.2.0'\n  - '@takazudo/zfb-slugify@10.2.0'\n",
    );
    const scopes = { fixtures: { workspaceFile: "pnpm-workspace.yaml", manifests: ["fixtures/engine-host/package.json"] } };
    const opts = { root, scope: "fixtures", scopes, registry: fixtureRegistry(reg), now: Date.parse(NOW) };
    const third = await buildPlan(opts);
    assert.deepEqual(third.updates, [], "fresh-allowed is excluded only in the root file, not in the fixture's own");
    const zudo = await buildPlan({ ...opts, group: "zudo" });
    assert.deepEqual(zudo.updates.map((u) => u.to).sort(), ["10.2.1", "10.3.0"]);
    assert.deepEqual(
      zudo.exclusionMoves.map((m) => m.to).sort(),
      ["@takazudo/zfb-linux-x64-gnu@10.3.0", "@takazudo/zfb-md-wasm@10.2.1", "@takazudo/zfb-slugify@10.3.0"],
      "an exact bump wins over the zfb family prefix",
    );
    assert.ok(zudo.exclusionMoves.every((m) => m.file === "fixtures/engine-host/pnpm-workspace.yaml"), "never another scope's file");
  });

  test("a planned version whose own peer range the scope cannot meet is an error", async () => {
    const registry = {
      ...REGISTRY,
      "left-pad": {
        ...REGISTRY["left-pad"],
        versions: { ...REGISTRY["left-pad"].versions, "1.1.0": { peerDependencies: { "zero-lib": "^0.5.0" } } },
      },
    };
    const { root, reg } = workspace({ registry });
    const p = await buildPlan({ root, registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    assert.ok(p.errors.some((e) => e.name === "left-pad" && /needs zero-lib \^0\.5\.0/.test(e.error)));
  });

  test("peers outside the selected group or --only are still checked", async () => {
    const registry = {
      ...REGISTRY,
      "@takazudo/zfb": {
        ...packument({ "10.2.0": old, "10.3.0": old }, { latest: "10.3.0" }),
        versions: { "10.2.0": {}, "10.3.0": { peerDependencies: { "zero-lib": "^0.5.0" } } },
      },
      "left-pad": {
        ...REGISTRY["left-pad"],
        versions: { ...REGISTRY["left-pad"].versions, "1.1.0": { peerDependencies: { aliased: "^6.0.0" } } },
      },
    };
    const { root, reg } = workspace({ registry });
    const opts = { root, registry: fixtureRegistry(reg), now: Date.parse(NOW) };
    const zudo = await buildPlan({ ...opts, group: "zudo" });
    assert.ok(zudo.errors.some((e) => /needs zero-lib \^0\.5\.0, the scope has 0\.4\.2/.test(e.error)), "a third-party peer blocks a first-party bump");
    const only = await buildPlan({ ...opts, only: ["left-pad"] });
    assert.ok(only.errors.some((e) => /needs aliased \^6\.0\.0, the scope has 5\.0\.3/.test(e.error)), "a peer outside --only is still judged");
  });

  test("a declared range is judged by the newest version it resolves to", async () => {
    const registry = {
      ...REGISTRY,
      "left-pad": {
        ...REGISTRY["left-pad"],
        versions: { ...REGISTRY["left-pad"].versions, "1.1.0": { peerDependencies: { "aliased-real": "^5.0.2" } } },
      },
    };
    const { root, reg } = workspace({ registry });
    const p = await buildPlan({ root, registry: fixtureRegistry(reg), now: Date.parse(NOW), only: ["left-pad"] });
    assert.deepEqual(p.errors, [], "^5.0.0 resolves to 5.0.3, which meets ^5.0.2");
  });

  test("a first-party range is not moved out of itself", async () => {
    const registry = { ...REGISTRY, "@takazudo/editor": packument({ "0.1.5": old, "0.2.0": old }, { latest: "0.2.0" }) };
    const { root, reg } = workspace({ registry });
    const pkgFile = path.join(root, "package.json");
    const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
    pkg.dependencies["@takazudo/editor"] = "^0.1.5";
    writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    const p = await buildPlan({ root, group: "zudo", registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    assert.ok(!p.updates.some((u) => u.name === "@takazudo/editor"));
    assert.ok(p.decisions.some((d) => d.name === "@takazudo/editor" && d.available === "0.2.0"));
  });

  test("a fixture workspace's own packages are planned", async () => {
    const { root, reg } = workspace();
    mkdirSync(path.join(root, "fixtures/astro/apps/site"), { recursive: true });
    writeFileSync(path.join(root, "fixtures/astro/package.json"), `${JSON.stringify({ name: "astro" }, null, 2)}\n`);
    writeFileSync(path.join(root, "fixtures/astro/pnpm-workspace.yaml"), 'packages: ["apps/*"]\nminimumReleaseAgeExclude:\n  - "@takazudo/zfb-slugify@10.2.0"\n');
    writeFileSync(path.join(root, "fixtures/astro/apps/site/package.json"), `${JSON.stringify({ name: "site", dependencies: { "@takazudo/zfb": "10.2.0" } }, null, 2)}\n`);
    const scopes = { fixtures: { workspaceFile: "pnpm-workspace.yaml", manifests: ["fixtures/astro/package.json"] } };
    const p = await buildPlan({ root, scope: "fixtures", scopes, group: "zudo", registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    assert.deepEqual(p.updates.map((u) => u.file), ["fixtures/astro/apps/site/package.json"]);
    assert.deepEqual(p.exclusionMoves.map((m) => m.to), ["@takazudo/zfb-slugify@10.3.0"]);
  });

  test("named catalogs, overrides and aliases resolve to the right entry", async () => {
    const { root, reg } = workspace();
    writeFileSync(
      path.join(root, "pnpm-workspace.yaml"),
      [
        "packages:",
        '  - "."',
        "overrides:",
        "  cat-lib: ^2.0.0",
        "catalog:",
        "  cat-lib: ^2.0.0",
        "catalogs:",
        "  legacy:",
        "    zero-lib: ^0.4.0",
        "",
      ].join("\n"),
    );
    writeFileSync(
      path.join(root, "package.json"),
      `${JSON.stringify({ name: "root", dependencies: { "cat-lib": "catalog:", "zero-lib": "catalog:legacy", bare: "npm:left-pad" } }, null, 2)}\n`,
    );
    const planFile = path.join(root, "plan.json");
    const out = run("deps.mjs", ["plan", "--json", "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(out.status, 0, out.stdout);
    const plan = JSON.parse(out.stdout);
    assert.deepEqual(plan.updates.map((u) => [u.field, u.name, u.to]).sort(), [
      ["catalog", "cat-lib", "^2.0.4"],
      ["catalogs.legacy", "zero-lib", "^0.4.2"],
    ]);
    assert.ok(plan.kept.some((k) => k.name === "bare"), "an alias without a version is left alone");
    writeFileSync(planFile, out.stdout);
    const res = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(res.status, 0, res.stderr);
    const ws = readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
    assert.match(ws, /overrides:\n {2}cat-lib: \^2\.0\.0\ncatalog:\n {2}cat-lib: \^2\.0\.4\n/, "overrides stay untouched");
    assert.match(ws, /legacy:\n {4}zero-lib: \^0\.4\.2\n$/);
  });

  test("tilde ranges stay in their minor, default catalogs under catalogs:, and exclusions move only in their list", async () => {
    const registry = { ...REGISTRY, "@takazudo/zfb-slugify": packument({ "10.2.0": old }) };
    const { root, reg } = workspace({ registry });
    writeFileSync(
      path.join(root, "pnpm-workspace.yaml"),
      [
        "packages:",
        '  - "."',
        "trustPolicyExclude:",
        "  - '@takazudo/zfb-slugify@10.2.0'",
        "minimumReleaseAgeExclude:",
        "  - '@takazudo/*'",
        "  - '@takazudo/zfb-slugify@10.2.0'",
        "catalogs:",
        "    default:",
        "        cat-lib: ^2.0.0",
        "",
      ].join("\n"),
    );
    writeFileSync(
      path.join(root, "package.json"),
      `${JSON.stringify({ name: "root", dependencies: { "left-pad": "~1.0.0", "tilde-lib": "~1.2.3", "cat-lib": "catalog:", "@takazudo/zfb": "10.2.0" } }, null, 2)}\n`,
    );
    const p = await buildPlan({ root, registry: fixtureRegistry(reg), now: Date.parse(NOW) });
    assert.deepEqual(p.updates.map((u) => [u.field, u.name, u.to]), [
      ["dependencies", "tilde-lib", "~1.2.5"],
      ["catalogs.default", "cat-lib", "^2.0.4"],
    ]);
    assert.ok(p.decisions.some((d) => d.name === "tilde-lib" && d.available === "1.3.0"), "the minor is still offered as a decision");
    assert.ok(p.decisions.some((d) => d.name === "left-pad" && /~ range/.test(d.reason)));
    for (const group of ["third-party", "zudo"]) {
      const planFile = path.join(root, `${group}.json`);
      writeFileSync(planFile, run("deps.mjs", ["plan", "--json", "--group", group, "--root", root, "--registry-fixture", reg, "--now", NOW]).stdout);
      const res = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", NOW]);
      assert.equal(res.status, 0, res.stderr);
    }
    const ws = readFileSync(path.join(root, "pnpm-workspace.yaml"), "utf8");
    assert.match(ws, /trustPolicyExclude:\n {2}- '@takazudo\/zfb-slugify@10\.2\.0'/);
    assert.match(ws, /- '@takazudo\/zfb-slugify@10\.3\.0'\ncatalogs:/);
    assert.match(ws, / {8}cat-lib: \^2\.0\.4\n$/);
  });

  test("catalog entries are grouped and filtered by the package they really install", async () => {
    const registry = {
      ...REGISTRY,
      "@takazudo/zudo-doc": packument({ "19.3.1": old, "19.3.3": fresh }, { latest: "19.3.3" }),
    };
    const { root, reg } = workspace({ registry });
    writeFileSync(
      path.join(root, "pnpm-workspace.yaml"),
      [
        "packages:",
        '  - "."',
        "minimumReleaseAgeExclude:",
        "  - '@takazudo/*'",
        "catalog:",
        "  local-doc: npm:@takazudo/zudo-doc@^19.3.1",
        "  plain-pad: npm:left-pad@^1.0.0",
        "catalogs:",
        "  named:",
        "    named-doc: npm:@takazudo/zudo-doc@^19.3.1",
        "    named-pad: npm:left-pad@^1.0.0",
        "",
      ].join("\n"),
    );
    writeFileSync(
      path.join(root, "package.json"),
      `${JSON.stringify(
        {
          name: "root",
          dependencies: { "local-doc": "catalog:", "plain-pad": "catalog:", "named-doc": "catalog:named", "named-pad": "catalog:named" },
          // a first-party key aliased to a third-party package, and the reverse
          devDependencies: { "@takazudo/fake": "npm:left-pad@^1.0.0", "third-key": "npm:@takazudo/zudo-doc@^19.3.1" },
        },
        null,
        2,
      )}\n`,
    );
    const opts = { root, registry: fixtureRegistry(reg), now: Date.parse(NOW) };
    const rows = (p) => p.updates.map((u) => `${u.field}:${u.name}:${u.to}`).sort();

    const third = await buildPlan(opts);
    assert.deepEqual(rows(third), [
      "catalog:plain-pad:npm:left-pad@^1.1.0",
      "catalogs.named:named-pad:npm:left-pad@^1.1.0",
      "devDependencies:@takazudo/fake:npm:left-pad@^1.1.0",
    ]);
    assert.deepEqual(third.errors, []);

    const zudo = await buildPlan({ ...opts, group: "zudo" });
    assert.deepEqual(rows(zudo), [
      "catalog:local-doc:npm:@takazudo/zudo-doc@^19.3.3",
      "catalogs.named:named-doc:npm:@takazudo/zudo-doc@^19.3.3",
      "devDependencies:third-key:npm:@takazudo/zudo-doc@^19.3.3",
    ]);

    const byTarget = await buildPlan({ ...opts, group: "zudo", only: ["@takazudo/zudo-doc"] });
    assert.equal(byTarget.updates.length, 3, "only matches the real package name");
    const byKey = await buildPlan({ ...opts, only: ["named-pad"] });
    assert.deepEqual(rows(byKey), ["catalogs.named:named-pad:npm:left-pad@^1.1.0"]);
    assert.deepEqual(rows(await buildPlan({ ...opts, only: ["local-doc"] })), [], "a first-party target never enters the third-party plan");
  });

  const planFileFor = (root) => path.join(root, "typo.json");

  test("the CLI --only flag filters by real package or installed key and needs a value", async () => {
    const registry = {
      ...REGISTRY,
      "@takazudo/zudo-doc": packument({ "19.3.1": old, "19.3.3": old }, { latest: "19.3.3" }),
      "@takazudo/zudo-doc-history-server": packument({ "19.3.1": old, "19.3.3": old }, { latest: "19.3.3" }),
    };
    const { root, reg } = workspace({ registry });
    const pkgFile = path.join(root, "package.json");
    const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
    pkg.dependencies["@takazudo/zudo-doc"] = "19.3.1";
    pkg.dependencies["@takazudo/zudo-doc-history-server"] = "19.3.1";
    pkg.devDependencies["doc-alias"] = "npm:@takazudo/zudo-doc@19.3.1";
    writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    const base = ["--group", "zudo", "--json", "--root", root, "--registry-fixture", reg, "--now", NOW];
    const planOf = (extra) => {
      const res = run("deps.mjs", ["plan", ...extra, ...base]);
      assert.equal(res.status, 0, res.stderr);
      return JSON.parse(res.stdout);
    };
    const names = (p) => [...new Set(p.updates.map((u) => u.name))].sort();

    const byTarget = planOf(["--only", "@takazudo/zudo-doc"]);
    assert.deepEqual(byTarget.only, ["@takazudo/zudo-doc"]);
    assert.deepEqual(names(byTarget), ["@takazudo/zudo-doc", "doc-alias"], "history-server is not included");
    assert.deepEqual(names(planOf(["--only=doc-alias"])), ["doc-alias"], "an installed alias key works");
    assert.deepEqual(names(planOf(["--only", "@takazudo/zfb,@takazudo/zudo-doc-history-server"])), [
      "@takazudo/zfb",
      "@takazudo/zudo-doc-history-server",
    ]);
    assert.deepEqual(names(planOf(["@takazudo/zfb"])), ["@takazudo/zfb"], "positional names still work");

    const typo = run("deps.mjs", ["--apply", planFileFor(root), "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(typo.status, 2, "an unknown flag such as --apply is refused, not treated as a dry run");
    assert.match(typo.stderr, /unknown option --apply/);

    for (const bad of [["--only"], ["--only", "--json"], ["--only="], ["--only", ","]]) {
      const res = run("deps.mjs", ["plan", ...bad, "--group", "zudo", "--root", root, "--registry-fixture", reg, "--now", NOW]);
      assert.equal(res.status, 2, `${bad.join(" ")} must be rejected`);
      assert.match(res.stderr, /--only needs a package name/);
    }

    const planFile = path.join(root, "only.json");
    writeFileSync(planFile, JSON.stringify(byTarget));
    const before = treeHash(root, ["package.json"]);
    const mixed = run("deps.mjs", ["apply", "--plan", planFile, "--only", "@takazudo/zfb", "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(mixed.status, 2, "apply never widens or changes the reviewed filter");
    assert.equal(treeHash(root, ["package.json"]), before);
    const applied = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", NOW]);
    assert.equal(applied.status, 0, applied.stderr);
    const after = JSON.parse(readFileSync(pkgFile, "utf8"));
    assert.equal(after.dependencies["@takazudo/zudo-doc"], "19.3.3");
    assert.equal(after.dependencies["@takazudo/zudo-doc-history-server"], "19.3.1");
  });

  test("a resolution failure or a changed resolution writes nothing", async () => {
    const { root, reg, files } = workspace();
    const planFile = path.join(root, "plan.json");
    writeFileSync(planFile, run("deps.mjs", ["plan", "--json", "--root", root, "--registry-fixture", reg, "--now", NOW]).stdout);
    const before = treeHash(root, files);

    const broken = { ...REGISTRY };
    delete broken["zero-lib"];
    const brokenReg = path.join(root, "broken.json");
    writeFileSync(brokenReg, JSON.stringify(broken));
    const failed = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", brokenReg, "--now", NOW]);
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /nothing written/);
    assert.equal(treeHash(root, files), before);

    const later = run("deps.mjs", ["apply", "--plan", planFile, "--root", root, "--registry-fixture", reg, "--now", "2027-01-03T00:00:00.000Z"]);
    assert.equal(later.status, 1, "left-pad 1.2.0 aged in, so the plan differs");
    assert.match(later.stderr, /differs from the reviewed plan/);
    assert.equal(treeHash(root, files), before);
  });
});
