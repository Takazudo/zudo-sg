import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

// True when the module is the entry script, also under symlinked or
// percent-encoded paths.
export function isMain(moduleUrl) {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(fileURLToPath(moduleUrl)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

export function parseFrontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!match) return null;
  const data = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value.startsWith('"') && value.endsWith('"')) value = JSON.parse(value);
    else if (value === "true" || value === "false") value = value === "true";
    data[kv[1]] = value;
  }
  return { data, body: text.slice(match[0].length) };
}

export function readText(root, rel) {
  return readFileSync(path.join(root, rel), "utf8");
}

export function isRegularFile(root, rel) {
  const abs = path.join(root, rel);
  return existsSync(abs) && lstatSync(abs).isFile();
}

export function isSymlink(root, rel) {
  try {
    return lstatSync(path.join(root, rel)).isSymbolicLink();
  } catch {
    return false;
  }
}

const BOOLEAN_FLAGS = new Set(["json", "check"]);

export function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const [key, inline] = arg.slice(2).split("=", 2);
    if (inline !== undefined) flags[key] = inline;
    else if (!BOOLEAN_FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) flags[key] = argv[++i];
    else flags[key] = true;
  }
  return { flags, positional };
}
