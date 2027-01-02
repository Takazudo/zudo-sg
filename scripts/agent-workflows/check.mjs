#!/usr/bin/env node
// Static checks for the agent workflow setup: instruction scopes, canonical
// skills, generated entries, the migration map and workflow triggers.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";
import { diffGenerated, expectedFiles } from "./generate.mjs";
import { CANONICAL_ROOT, CLIENTS, INSTRUCTION_SCOPES, SKILLS } from "./manifest.mjs";
import { REPO_ROOT, isRegularFile, isSymlink, isMain, parseArgs, parseFrontmatter, readText } from "./lib.mjs";

const WALK_SKIP = new Set(["node_modules", ".git", "dist", ".zfb", "test-results", "playwright-report", ".tarball", "worktrees"]);
// doc/ publishes AGENTS.md copies here at build time; they are not sources.
const GENERATED_DOCS = "doc/src/content/docs/claude";
export const MAP_FILE = "docs/agent-workflows.md";

function walk(root, dir = "", out = []) {
  let entries = [];
  try {
    entries = readdirSync(path.join(root, dir), { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) {
      if (WALK_SKIP.has(e.name) || rel === GENERATED_DOCS) continue;
      walk(root, rel, out);
    } else if (e.name === "CLAUDE.md" || e.name === "AGENTS.md") out.push(rel);
  }
  return out;
}

// Tracked and untracked-but-not-ignored files when git is available, so local
// worktrees and other ignored copies are not reported; a plain walk otherwise.
function instructionFiles(root) {
  try {
    const out = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "--", "CLAUDE.md", "AGENTS.md", "**/CLAUDE.md", "**/AGENTS.md"],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
    );
    const top = execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    if (path.resolve(top) === path.resolve(root)) {
      return [...new Set(out.split("\n").filter(Boolean))].filter((f) => !f.startsWith(`${GENERATED_DOCS}/`));
    }
  } catch {}
  return walk(root);
}

const scopeFile = (scope, name) => (scope === "." ? name : `${scope}/${name}`);

export function checkInstructions(root) {
  const problems = [];
  for (const scope of INSTRUCTION_SCOPES) {
    const agents = scopeFile(scope, "AGENTS.md");
    const claude = scopeFile(scope, "CLAUDE.md");
    if (!isRegularFile(root, agents)) problems.push(`${agents} must be a regular file`);
    if (!isRegularFile(root, claude)) {
      problems.push(`${claude} must be a regular file`);
      continue;
    }
    const lines = readText(root, claude).split("\n");
    if (lines[0] !== "@AGENTS.md") problems.push(`${claude} must start with the single line @AGENTS.md`);
    if (lines.slice(1).some((l) => l.trim() === "@AGENTS.md")) problems.push(`${claude} imports AGENTS.md more than once`);
  }
  const known = new Set(INSTRUCTION_SCOPES.flatMap((s) => [scopeFile(s, "AGENTS.md"), scopeFile(s, "CLAUDE.md")]));
  for (const rel of instructionFiles(root)) {
    if (!known.has(rel)) problems.push(`${rel} is not a maintained scope; add it to INSTRUCTION_SCOPES and ${MAP_FILE}`);
  }
  if (!isRegularFile(root, MAP_FILE)) problems.push(`${MAP_FILE} is missing`);
  else {
    const map = readText(root, MAP_FILE);
    for (const scope of INSTRUCTION_SCOPES) {
      if (!map.includes(`\`${scopeFile(scope, "AGENTS.md")}\``)) problems.push(`${MAP_FILE} does not list ${scopeFile(scope, "AGENTS.md")}`);
    }
  }
  return problems;
}

export function checkSkills(root) {
  const problems = [];
  const names = new Set(SKILLS.map((s) => s.name));
  for (const skill of SKILLS) {
    const rel = `${CANONICAL_ROOT}/${skill.name}/SKILL.md`;
    if (isSymlink(root, `${CANONICAL_ROOT}/${skill.name}`) || !isRegularFile(root, rel)) {
      problems.push(`${rel} must be a regular file`);
      continue;
    }
    const text = readText(root, rel);
    const fm = parseFrontmatter(text);
    if (!fm) {
      problems.push(`${rel} has no frontmatter`);
      continue;
    }
    if (fm.data.name !== skill.name) problems.push(`${rel} name must be ${skill.name}`);
    if (fm.data.description !== skill.description) problems.push(`${rel} description differs from manifest.mjs`);
    if (skill.kind === "alias") {
      if (!names.has(skill.target)) problems.push(`${skill.name} targets unknown skill ${skill.target}`);
      if (!fm.body.includes(`${CANONICAL_ROOT}/${skill.target}/SKILL.md`)) problems.push(`${rel} must point to ${CANONICAL_ROOT}/${skill.target}/SKILL.md`);
    }
    if (/\$HOME|~\/|process\.env\.HOME/.test(text)) problems.push(`${rel} must not depend on a home directory`);
  }
  let dirs = [];
  try {
    dirs = readdirSync(path.join(root, CANONICAL_ROOT));
  } catch {}
  for (const d of dirs) if (!names.has(d)) problems.push(`${CANONICAL_ROOT}/${d} is not listed in manifest.mjs`);
  for (const client of Object.values(CLIENTS)) {
    for (const skill of SKILLS) {
      if (isSymlink(root, `${client.root}/${skill.name}`)) problems.push(`${client.root}/${skill.name} must not be a symlink`);
    }
  }
  return problems;
}

function onBlock(text) {
  const m = /^on:\n([\s\S]*?)^(?=\S)/m.exec(text);
  return m ? m[1] : "";
}

function branchesUnder(block, event) {
  const m = new RegExp(`^  ${event}:\\n([\\s\\S]*?)(?=^  \\S|(?![\\s\\S]))`, "m").exec(block);
  if (!m) return null;
  const b = /^    branches:\n((?:^      - .*\n?)+)/m.exec(m[1]);
  if (!b) return [];
  return b[1].split("\n").filter(Boolean).map((l) => l.replace(/^\s+-\s+/, "").replace(/^['"]|['"]$/g, ""));
}

export function checkWorkflows(root) {
  const problems = [];
  const wf = (name) => {
    const rel = `.github/workflows/${name}`;
    return isRegularFile(root, rel) ? onBlock(readText(root, rel)) : null;
  };
  for (const name of ["pr-checks.yml", "preview-deploy.yml"]) {
    const block = wf(name);
    const branches = block === null ? null : branchesUnder(block, "pull_request");
    if (!branches?.includes("main") || !branches.includes("develop")) {
      problems.push(`${name}: pull_request must target main and develop`);
    }
  }
  const main = wf("main-deploy.yml");
  const mainPush = main === null ? null : branchesUnder(main, "push");
  if (JSON.stringify(mainPush) !== JSON.stringify(["main"]) || /pull_request|workflow_dispatch/.test(main ?? "")) {
    problems.push("main-deploy.yml: production deploy must run only on push to main");
  }
  for (const name of ["publish-zudo-sg.yml", "publish-create-zudo-sg.yml"]) {
    const block = wf(name);
    if (block === null || /branches:|pull_request/.test(block) || !/tags:/.test(block)) {
      problems.push(`${name}: publication must start only from tags or an explicit dispatch`);
    }
  }
  const release = wf("release.yml");
  if (release === null || release.trim().split("\n")[0].trim() !== "workflow_dispatch:" || /push:|pull_request/.test(release)) {
    problems.push("release.yml: the coordinator must start only from workflow_dispatch");
  }
  return problems;
}

export function runChecks(root = REPO_ROOT) {
  return [...checkInstructions(root), ...checkSkills(root), ...diffGenerated(root), ...checkWorkflows(root)];
}

if (isMain(import.meta.url)) {
  const { flags } = parseArgs(process.argv.slice(2));
  const root = flags.root ? path.resolve(flags.root) : REPO_ROOT;
  const problems = runChecks(root);
  for (const p of problems) console.error(`agent-workflows: ${p}`);
  if (problems.length) process.exitCode = 1;
  else console.log(
    `agent-workflows: ok (${INSTRUCTION_SCOPES.length} instruction scopes, ${SKILLS.length} canonical entries, ${expectedFiles().size} generated entries, workflow triggers)`,
  );
}
