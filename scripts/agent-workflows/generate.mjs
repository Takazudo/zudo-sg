#!/usr/bin/env node
// Writes the Claude and Grok skill entries from manifest.mjs and the canonical
// .agents/skills files. `--check` reports drift without writing.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CANONICAL_ROOT, CLIENTS, GENERATED_MARKER, SKILLS } from "./manifest.mjs";
import { REPO_ROOT, isMain, isRegularFile, isSymlink, parseArgs, readText } from "./lib.mjs";

// Plain scalars where YAML allows them, matching what the repository's
// Markdown formatter (run by the pre-commit hook) writes back.
function yamlString(value) {
  const plain =
    /^[A-Za-z0-9(][^'"]*$/.test(value) &&
    !/: | #|:$/.test(value) &&
    !/^(true|false|null|yes|no|on|off|~|[-+]?\d[\d._]*)$/i.test(value);
  return plain ? value : JSON.stringify(value);
}

export function renderWrapper(skill, client) {
  const canonical = `${CANONICAL_ROOT}/${skill.name}/SKILL.md`;
  const lines = ["---", `name: ${skill.name}`, `description: ${yamlString(skill.description)}`];
  if (client === "claude") {
    if (skill.userInvocable) lines.push("user-invocable: true");
    if (skill.disableModelInvocation) lines.push("disable-model-invocation: true");
    if (skill.argumentDescription) lines.push(`argument-description: ${yamlString(skill.argumentDescription)}`);
  }
  lines.push("---", "", GENERATED_MARKER, "", `# ${skill.name}`, "");
  const alias = skill.kind === "alias" ? `, an alias of \`${skill.target}\`` : "";
  lines.push(
    `${CLIENTS[client].label} entry for \`${skill.name}\`${alias}. Read \`${canonical}\``,
    "from the repository root and follow it exactly; it is the only source of this workflow.",
  );
  if (skill.argumentDescription) lines.push("", `Arguments: ${skill.argumentDescription}`);
  lines.push("");
  return lines.join("\n");
}

export function expectedFiles() {
  const files = new Map();
  for (const client of Object.keys(CLIENTS)) {
    for (const skill of SKILLS) {
      files.set(`${CLIENTS[client].root}/${skill.name}/SKILL.md`, renderWrapper(skill, client));
    }
  }
  return files;
}

// Directories under a client root that the generator owns: those named in the
// manifest, plus stale generated ones (marker present) left from a removed entry.
export function staleGenerated(root) {
  const stale = [];
  for (const client of Object.keys(CLIENTS)) {
    const dir = path.join(root, CLIENTS[client].root);
    let names = [];
    try {
      names = readdirSync(dir);
    } catch {
      continue;
    }
    for (const name of names) {
      const rel = `${CLIENTS[client].root}/${name}/SKILL.md`;
      if (SKILLS.some((s) => s.name === name)) continue;
      if (isRegularFile(root, rel) && readText(root, rel).includes(GENERATED_MARKER)) {
        stale.push(`${CLIENTS[client].root}/${name}`);
      }
    }
  }
  return stale;
}

export function diffGenerated(root = REPO_ROOT) {
  const problems = [];
  for (const [rel, content] of expectedFiles()) {
    if (!isRegularFile(root, rel)) problems.push(`missing or not a regular file: ${rel}`);
    else if (readText(root, rel) !== content) problems.push(`out of date: ${rel}`);
  }
  for (const dir of staleGenerated(root)) problems.push(`stale generated entry: ${dir}`);
  return problems;
}

export function generate(root = REPO_ROOT) {
  // Writing through a linked directory would overwrite the canonical file.
  for (const client of Object.values(CLIENTS)) {
    const links = [client.root.split("/")[0], client.root, ...SKILLS.map((s) => `${client.root}/${s.name}`)].filter((rel) =>
      isSymlink(root, rel),
    );
    if (links.length) throw new Error(`refusing to write through symlinks: ${links.join(", ")}; remove them first`);
  }
  const written = [];
  for (const [rel, content] of expectedFiles()) {
    const abs = path.join(root, rel);
    if (isRegularFile(root, rel) && readText(root, rel) === content) continue;
    rmSync(abs, { force: true, recursive: true });
    mkdirSync(path.dirname(abs), { recursive: true });
    writeFileSync(abs, content);
    written.push(rel);
  }
  for (const dir of staleGenerated(root)) {
    rmSync(path.join(root, dir), { recursive: true, force: true });
    written.push(`${dir} (removed)`);
  }
  return written;
}

if (isMain(import.meta.url)) {
  const { flags } = parseArgs(process.argv.slice(2));
  const root = flags.root ? path.resolve(flags.root) : REPO_ROOT;
  if (flags.check) {
    const problems = diffGenerated(root);
    for (const p of problems) console.error(`agent-workflows: ${p}`);
    if (problems.length) {
      console.error("Run: node scripts/agent-workflows/generate.mjs");
      process.exit(1);
    }
    console.log(`agent-workflows: ${expectedFiles().size} generated entries up to date`);
  } else {
    const written = generate(root);
    console.log(written.length ? written.map((w) => `wrote ${w}`).join("\n") : "agent-workflows: nothing to write");
  }
}
