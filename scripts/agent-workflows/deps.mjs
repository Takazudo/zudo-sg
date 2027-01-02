#!/usr/bin/env node
// Local dependency planner. `plan` resolves every selected dependency once and
// prints the plan without writing anything. `apply --plan <file>` resolves
// again, refuses unless the result equals the reviewed plan, then writes all
// manifests together. Any resolution error means nothing is written.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT, isMain, parseArgs } from "./lib.mjs";

// pnpm's default minimumReleaseAge (minutes); the workspace does not override it.
export const MIN_RELEASE_AGE_MINUTES = 1440;
const DEP_FIELDS = ["dependencies", "devDependencies", "optionalDependencies"];
const FIRST_PARTY = /^@takazudo\//;

export const SCOPES = {
  root: { workspaceFile: "pnpm-workspace.yaml", manifests: null },
  deploy: { workspaceFile: "tools/deploy/pnpm-workspace.yaml", manifests: ["tools/deploy/package.json"] },
  fixtures: {
    workspaceFile: "pnpm-workspace.yaml",
    manifests: [
      "fixtures/astro-react/package.json",
      "fixtures/descriptor-host/package.json",
      "fixtures/engine-host/package.json",
      "fixtures/react-descriptor-host/package.json",
    ],
  },
};

// ---- minimal semver -------------------------------------------------------

export function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(v).trim());
  if (!m) return null;
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ? m[4].split(".") : [] };
}

export function compare(a, b) {
  const x = typeof a === "string" ? parseVersion(a) : a;
  const y = typeof b === "string" ? parseVersion(b) : b;
  for (const k of ["major", "minor", "patch"]) if (x[k] !== y[k]) return x[k] - y[k];
  if (!x.pre.length || !y.pre.length) return y.pre.length - x.pre.length;
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i];
    const q = y.pre[i];
    if (p === undefined) return -1;
    if (q === undefined) return 1;
    const pn = /^\d+$/.test(p);
    const qn = /^\d+$/.test(q);
    if (pn && qn && +p !== +q) return +p - +q;
    if (pn !== qn) return pn ? -1 : 1;
    if (p !== q) return p < q ? -1 : 1;
  }
  return 0;
}

function comparatorOk(version, op, target) {
  const c = compare(version, target);
  return { ">": c > 0, ">=": c >= 0, "<": c < 0, "<=": c <= 0, "=": c === 0 }[op];
}

// Partial version parts: `1`, `1.2`, `1.x`, `1.2.*` -> [1], [1, 2] (with prerelease kept).
function partialOf(text) {
  const m = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(text);
  if (!m) return null;
  const nums = [];
  for (const p of [m[1], m[2], m[3]]) {
    if (p === undefined || /^[xX*]$/.test(p)) break;
    nums.push(+p);
  }
  return { nums, pre: m[4] ? m[4].split(".") : [] };
}

const vstr = (ma, mi, pa, pre = []) => `${ma}.${mi}.${pa}${pre.length ? `-${pre.join(".")}` : ""}`;

// Desugars one range token into [op, version] comparators, as node-semver does.
function desugar(op, text) {
  const p = partialOf(text);
  if (!p) return null;
  const [M, m, pa] = p.nums;
  const n = p.nums.length;
  if (n === 0) return op === "<" || op === ">" ? [["<", "0.0.0-0"]] : [];
  const low = vstr(M, m ?? 0, pa ?? 0, n === 3 ? p.pre : []);
  const nextMajor = vstr(M + 1, 0, 0, ["0"]);
  const nextMinor = vstr(M, (m ?? 0) + 1, 0, ["0"]);
  const upperOfPartial = n === 1 ? nextMajor : nextMinor;
  switch (op) {
    case "^":
      if (n === 1 || M > 0) return [[">=", low], ["<", nextMajor]];
      if (n === 2 || m > 0) return [[">=", low], ["<", nextMinor]];
      return [[">=", low], ["<", vstr(0, 0, pa + 1, ["0"])]];
    case "~":
      return [[">=", low], ["<", n === 1 ? nextMajor : nextMinor]];
    case "":
    case "=":
      return n === 3 ? [["=", low]] : [[">=", low], ["<", upperOfPartial]];
    case ">":
      return n === 3 ? [[">", low]] : [[">=", upperOfPartial]];
    case ">=":
      return [[">=", low]];
    case "<":
      return [["<", n === 3 ? low : vstr(M, m ?? 0, 0, ["0"])]];
    case "<=":
      return n === 3 ? [["<=", low]] : [["<", upperOfPartial]];
    default:
      return null;
  }
}

// Supports exact, partial, ^, ~, x-ranges, hyphen ranges, comparator sets and ||.
// includePrerelease matches pnpm's peer resolution, which accepts prereleases.
export function satisfies(version, range, { includePrerelease = false } = {}) {
  const v = parseVersion(version);
  if (!v) return false;
  return range.split("||").some((raw) => {
    const comparators = [];
    const hyphen = /^\s*(\S+)\s+-\s+(\S+)\s*$/.exec(raw);
    if (hyphen) {
      const lo = desugar(">=", hyphen[1]);
      const hi = desugar("<=", hyphen[2]);
      if (!lo || !hi) return false;
      comparators.push(...lo, ...hi);
    } else {
      const tokens = raw.replace(/(>=|<=|>|<|=|\^|~)\s+/g, "$1").trim().split(/\s+/).filter(Boolean);
      for (const tok of tokens) {
        const m = /^(\^|~|>=|<=|>|<|=)?(.+)$/.exec(tok);
        const d = desugar(m[1] ?? "", m[2]);
        if (!d) return false;
        comparators.push(...d);
      }
    }
    if (!comparators.every(([op, t]) => comparatorOk(v, op, parseVersion(t)))) return false;
    if (!v.pre.length || includePrerelease) return true;
    // Without includePrerelease, a prerelease only matches a comparator on its own tuple.
    return comparators.some(([, t]) => {
      const c = parseVersion(t);
      return c.pre.length && c.pre[0] !== "0" && c.major === v.major && c.minor === v.minor && c.patch === v.patch;
    });
  });
}

export function level(from, to) {
  const a = parseVersion(from);
  const b = parseVersion(to);
  if (a.major !== b.major) return "major";
  if (a.minor !== b.minor) return a.major === 0 ? "major" : "minor";
  if (a.patch !== b.patch) return a.major === 0 && a.minor === 0 ? "major" : "patch";
  return "prerelease";
}

// ---- workspace yaml (only the keys this planner reads) ---------------------

export function parseWorkspaceYaml(text) {
  const out = { lists: {}, maps: {} };
  let key = null;
  let top = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/\s+#.*$/, "");
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const nested = /^(\s+)(['"]?[^'":\s]+['"]?):\s*$/.exec(line);
    if (nested && top) {
      // A second-level map such as `catalogs:` -> `react18:` -> entries.
      key = `${top}.${unquote(nested[2])}`;
      continue;
    }
    const topMatch = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (topMatch) {
      top = topMatch[1];
      key = top;
      const flow = /^\[(.*)\]$/.exec(topMatch[2].trim());
      if (flow) out.lists[key] = flow[1].split(",").map((x) => unquote(x)).filter(Boolean);
      continue;
    }
    const item = /^\s+-\s+(.+)$/.exec(line);
    if (item && key) {
      (out.lists[key] ??= []).push(unquote(item[1]));
      continue;
    }
    const entry = /^\s+(['"]?[^'":]+['"]?):\s*(.+)$/.exec(line);
    if (entry && key) (out.maps[key] ??= {})[unquote(entry[1])] = unquote(entry[2]);
  }
  return out;
}

function unquote(s) {
  const t = s.trim();
  return (t.startsWith("'") && t.endsWith("'")) || (t.startsWith('"') && t.endsWith('"')) ? t.slice(1, -1) : t;
}

export function ageExcluded(name, version, patterns) {
  return patterns.some((p) => {
    const at = p.lastIndexOf("@");
    const hasVersion = at > 0;
    const pName = hasVersion ? p.slice(0, at) : p;
    const pVer = hasVersion ? p.slice(at + 1) : null;
    const nameOk = pName.endsWith("/*") ? name.startsWith(pName.slice(0, -1)) : pName === name;
    return nameOk && (pVer === null || pVer === version);
  });
}

// ---- manifest discovery ---------------------------------------------------

function workspaceManifests(root, patterns) {
  const files = [];
  for (const pattern of patterns) {
    if (pattern.endsWith("/*")) {
      const dir = path.join(root, pattern.slice(0, -2));
      let names = [];
      try {
        names = readdirSafe(dir);
      } catch {
        continue;
      }
      for (const n of names.sort()) {
        const rel = path.posix.join(pattern.slice(0, -2), n, "package.json");
        try {
          readFileSync(path.join(root, rel));
          files.push(rel);
        } catch {}
      }
    } else {
      files.push(pattern === "." ? "package.json" : path.posix.join(pattern, "package.json"));
    }
  }
  return files;
}

function readdirSafe(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

// Kinds of spec: the planner only ever rewrites "range" and "pin" entries.
export function classifySpec(spec) {
  if (/^(workspace|file|link|portal|git\+|github:|https?:)/.test(spec) || (spec.includes("/") && !spec.startsWith("npm:"))) {
    return { kind: "local" };
  }
  if (spec.startsWith("catalog:")) return { kind: "catalog", catalog: spec.slice(8) || "default" };
  if (spec.startsWith("npm:")) {
    const body = spec.slice(4);
    const at = body.lastIndexOf("@");
    if (at <= 0) return { kind: "other" };
    return { kind: "alias", target: body.slice(0, at), range: body.slice(at + 1) };
  }
  if (parseVersion(spec)) return { kind: "pin", version: spec };
  const m = /^([\^~])(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/.exec(spec);
  if (m) return { kind: "range", op: m[1], version: m[2] };
  return { kind: "other" };
}

// ---- registry -------------------------------------------------------------

export function fixtureRegistry(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  return async (name) => {
    if (!(name in data)) throw new Error(`not found in registry fixture: ${name}`);
    return data[name];
  };
}

export function httpRegistry(base = process.env.npm_config_registry || "https://registry.npmjs.org") {
  return async (name) => {
    const url = `${base.replace(/\/$/, "")}/${name.replace("/", "%2f")}`;
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`registry ${res.status} for ${name}`);
    return res.json();
  };
}

function eligible(packument, name, nowMs, exclusions) {
  const times = packument.time ?? {};
  return Object.keys(packument.versions ?? {}).filter((v) => {
    if (!parseVersion(v)) return false;
    if (ageExcluded(name, v, exclusions)) return true;
    const t = Date.parse(times[v]);
    return Number.isFinite(t) && nowMs - t >= MIN_RELEASE_AGE_MINUTES * 60_000;
  });
}

function bestCompatible(versions, current) {
  const cur = parseVersion(current);
  const same = versions.filter((v) => {
    const p = parseVersion(v);
    if (p.pre.length || compare(p, cur) <= 0) return false;
    if (cur.major > 0) return p.major === cur.major;
    // ^0.0.x accepts only that patch, so no bump is compatible.
    return cur.minor > 0 && p.major === 0 && p.minor === cur.minor;
  });
  return same.sort(compare).at(-1) ?? null;
}

function newestMajor(versions, current) {
  const cur = parseVersion(current);
  const higher = versions.filter((v) => {
    const p = parseVersion(v);
    return !p.pre.length && compare(p, cur) > 0 && level(current, v) === "major";
  });
  return higher.sort(compare).at(-1) ?? null;
}

// ---- planning -------------------------------------------------------------

const bareTarget = (u) => u.to.replace(/^npm:.+@/, "").replace(/^[\^~]/, "");

export async function buildPlan({ root = REPO_ROOT, scope = "root", group = "third-party", only = [], registry, now = Date.now(), scopes = SCOPES }) {
  const scopeDef = scopes[scope];
  if (!scopeDef) throw new Error(`unknown scope ${scope}`);
  const ws = parseWorkspaceYaml(readFileSync(path.join(root, scopeDef.workspaceFile), "utf8"));
  // A fixture is its own pnpm workspace: its packages list adds manifests, and its
  // own pnpm-workspace.yaml (exclusions) applies to all of them.
  const workspaceOf = new Map();
  const manifests = [];
  for (const entry of scopeDef.manifests ?? workspaceManifests(root, ws.lists.packages ?? ["."])) {
    const dir = path.posix.dirname(entry);
    const own = path.posix.join(dir, "pnpm-workspace.yaml");
    if (!scopeDef.manifests || !existsSync(path.join(root, own))) {
      manifests.push(entry);
      workspaceOf.set(entry, scopeDef.workspaceFile);
      continue;
    }
    const ownWs = parseWorkspaceYaml(readFileSync(path.join(root, own), "utf8"));
    const patterns = (ownWs.lists.packages ?? []).map((p) => path.posix.join(dir, p));
    for (const file of [entry, ...workspaceManifests(root, patterns)]) {
      manifests.push(file);
      workspaceOf.set(file, own);
    }
  }
  const workspaceFor = (file) => workspaceOf.get(file) ?? scopeDef.workspaceFile;
  const exclusionCache = new Map();
  const exclusionsFor = (file) => {
    const wsFile = workspaceFor(file);
    if (!exclusionCache.has(wsFile)) {
      const parsed = parseWorkspaceYaml(readFileSync(path.join(root, wsFile), "utf8"));
      exclusionCache.set(wsFile, parsed.lists.minimumReleaseAgeExclude ?? []);
    }
    return exclusionCache.get(wsFile);
  };
  // Group and filter use the package that is really installed: for an npm: alias,
  // also one reached through a catalog, that is the alias target, not the key.
  const wanted = (registryName, installedName = registryName) =>
    (group === "zudo" ? FIRST_PARTY.test(registryName) : !FIRST_PARTY.test(registryName)) &&
    (!only.length || only.includes(registryName) || only.includes(installedName));

  const items = [];
  const kept = [];
  for (const file of manifests) {
    const pkg = JSON.parse(readFileSync(path.join(root, file), "utf8"));
    for (const field of DEP_FIELDS) {
      for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
        const c = classifySpec(spec);
        if (c.kind !== "catalog" && !wanted(c.kind === "alias" ? c.target : name, name)) continue;
        if (c.kind === "local" || c.kind === "other") {
          kept.push({ file, field, name, spec, reason: c.kind === "local" ? "workspace/local spec" : "unsupported spec" });
          continue;
        }
        if (c.kind === "catalog") {
          const wsFile = workspaceFor(file);
          const fileWs = parseWorkspaceYaml(readFileSync(path.join(root, wsFile), "utf8"));
          let field = c.catalog === "default" ? "catalog" : `catalogs.${c.catalog}`;
          if (!fileWs.maps[field] && c.catalog === "default" && fileWs.maps["catalogs.default"]) field = "catalogs.default";
          const catalog = fileWs.maps[field] ?? {};
          if (!(name in catalog)) {
            if (wanted(name)) items.push({ file, field, name, spec, error: `catalog entry ${c.catalog}:${name} not found` });
            continue;
          }
          const inner = classifySpec(catalog[name]);
          if (!wanted(inner.kind === "alias" ? inner.target : name, name)) continue;
          if (inner.kind === "local" || inner.kind === "other") {
            kept.push({ file: wsFile, field, name, spec: catalog[name], reason: inner.kind === "local" ? "workspace/local spec" : "unsupported spec" });
            continue;
          }
          items.push({ file: wsFile, field, name, spec: catalog[name], parsed: inner, via: file, catalog: true });
          continue;
        }
        items.push({ file, field, name, spec, parsed: c });
      }
    }
  }

  const unique = new Map();
  for (const item of items) {
    if (item.error) continue;
    const key = `${item.file}\0${item.field}\0${item.name}`;
    if (!unique.has(key)) unique.set(key, item);
  }

  const names = new Set();
  for (const item of unique.values()) {
    const p = item.parsed;
    const inner = p.kind === "alias" ? classifySpec(p.range) : p;
    item.inner = inner;
    item.registryName = p.kind === "alias" ? p.target : item.name;
    if (inner.kind === "pin" || inner.kind === "range") names.add(item.registryName);
  }

  const packuments = new Map();
  const errors = items.filter((i) => i.error).map((i) => ({ name: i.name, file: i.file, error: i.error }));
  const queue = [...names].sort();
  await Promise.all(
    Array.from({ length: Math.min(8, queue.length) }, async () => {
      while (queue.length) {
        const name = queue.shift();
        try {
          packuments.set(name, await registry(name));
        } catch (err) {
          errors.push({ name, error: String(err.message ?? err) });
        }
      }
    }),
  );

  const updates = [];
  const decisions = [];
  for (const item of [...unique.values()].sort((a, b) => `${a.file}${a.name}`.localeCompare(`${b.file}${b.name}`))) {
    const { inner, registryName } = item;
    if (inner.kind !== "pin" && inner.kind !== "range") {
      kept.push({ file: item.file, field: item.field, name: item.name, spec: item.spec, reason: "unsupported spec" });
      continue;
    }
    const doc = packuments.get(registryName);
    if (!doc) continue;
    const current = inner.version;
    let target = null;
    let reason;
    if (group === "zudo") {
      const channel = parseVersion(current).pre.length ? "next" : "latest";
      target = doc["dist-tags"]?.[channel] ?? null;
      reason = `newest on ${channel}`;
      if (!target) {
        errors.push({ name: registryName, error: `no ${channel} dist-tag` });
        continue;
      }
      if (compare(target, current) <= 0) target = null;
      else if (level(current, target) === "major") {
        // Compatible moves only; a major (or 0.x minor) also breaks the engine's peer floors.
        decisions.push({ file: item.file, name: item.name, from: item.spec, available: target, reason: `${channel} is a major update; needs a decision` });
        target = null;
      } else if (inner.kind === "range" && !satisfies(target, `${inner.op}${current}`)) {
        decisions.push({ file: item.file, name: item.name, from: item.spec, available: target, reason: `${channel} leaves the declared range` });
        target = null;
      }
    } else {
      const versions = eligible(doc, registryName, now, exclusionsFor(item.via ?? item.file));
      const major = newestMajor(versions, current);
      if (major) decisions.push({ file: item.file, name: item.name, from: current, available: major, reason: "major update needs a decision" });
      if (inner.kind === "pin") {
        const compatible = bestCompatible(versions, current);
        if (compatible) kept.push({ file: item.file, field: item.field, name: item.name, spec: item.spec, reason: `exact pin kept (${compatible} available)` });
        continue;
      }
      target = bestCompatible(versions, current);
      if (target && inner.op === "~" && !satisfies(target, `~${current}`)) {
        decisions.push({ file: item.file, name: item.name, from: item.spec, available: target, reason: "minor move outside a ~ range needs a decision" });
        // A ~ range still takes the newest patch inside its own minor.
        target = versions
          .filter((v) => !parseVersion(v).pre.length && compare(v, current) > 0 && satisfies(v, `~${current}`))
          .sort(compare)
          .at(-1) ?? null;
      }
      reason = `newest compatible, at least ${MIN_RELEASE_AGE_MINUTES} minutes old`;
    }
    if (!target) continue;
    const newInner = inner.kind === "range" ? `${inner.op}${target}` : target;
    const to = item.parsed.kind === "alias" ? `npm:${registryName}@${newInner}` : newInner;
    updates.push({ file: item.file, field: item.field, name: item.name, from: item.spec, to, level: level(current, target), reason });
  }

  // Each planned version's own peer requirements must accept what the scope will
  // have: the planned version of that peer, or its current declared version.
  // Fixtures are separate pnpm workspaces: compare versions within one workspace only.
  const wsOfUpdate = (u) => (u.file.endsWith("pnpm-workspace.yaml") ? u.file : workspaceFor(u.file));
  const wsOfItem = (item) => workspaceFor(item.via ?? item.file);
  // Every dependency of the scope counts, not only those the group or --only selected.
  const declared = new Map();
  const declare = (ws, installed, spec) => {
    const c = classifySpec(spec);
    const inner = c.kind === "alias" ? classifySpec(c.range) : c;
    const registryName = c.kind === "alias" ? c.target : installed;
    if (inner.kind === "pin") declared.set(`${ws}\0${installed}`, { pin: inner.version, registryName });
    if (inner.kind === "range") declared.set(`${ws}\0${installed}`, { range: `${inner.op}${inner.version}`, registryName });
  };
  for (const file of manifests) {
    const ws = workspaceFor(file);
    const wsMaps = parseWorkspaceYaml(readFileSync(path.join(root, ws), "utf8")).maps;
    const pkg = JSON.parse(readFileSync(path.join(root, file), "utf8"));
    for (const field of DEP_FIELDS) {
      for (const [installed, spec] of Object.entries(pkg[field] ?? {})) {
        if (spec.startsWith("catalog:")) {
          const name = spec.slice(8) || "default";
          const cat = name === "default" ? wsMaps.catalog ?? wsMaps["catalogs.default"] : wsMaps[`catalogs.${name}`];
          if (cat?.[installed]) declare(ws, installed, cat[installed]);
        } else declare(ws, installed, spec);
      }
    }
  }
  const peerDocs = new Map(packuments);
  const peerDoc = async (name) => {
    if (!peerDocs.has(name)) {
      try {
        peerDocs.set(name, await registry(name));
      } catch (err) {
        peerDocs.set(name, { error: String(err.message ?? err) });
      }
    }
    return peerDocs.get(name);
  };
  for (const u of updates) {
    const item = [...unique.values()].find((i) => i.file === u.file && i.field === u.field && i.name === u.name);
    const target = bareTarget(u);
    const peers = packuments.get(item?.registryName ?? u.name)?.versions?.[target]?.peerDependencies ?? {};
    for (const [peer, range] of Object.entries(peers)) {
      const plannedPeer = updates.find((x) => x.name === peer && wsOfUpdate(x) === wsOfUpdate(u));
      // A declared range counts as the newest published version inside it (what an
      // install resolves); without its packument the peer is not judged.
      const spec = declared.get(`${wsOfUpdate(u)}\0${peer}`);
      let have = plannedPeer ? bareTarget(plannedPeer) : spec?.pin;
      if (!have && spec?.range) {
        const doc = await peerDoc(spec.registryName);
        if (doc.error) {
          errors.push({ name: u.name, file: u.file, error: `cannot check peer ${peer}: ${doc.error}` });
          continue;
        }
        have = Object.keys(doc.versions ?? {})
          .filter((v) => parseVersion(v) && satisfies(v, spec.range))
          .sort(compare)
          .at(-1);
      }
      if (have && !satisfies(have, range, { includePrerelease: true })) {
        errors.push({ name: u.name, file: u.file, error: `${u.name}@${target} needs ${peer} ${range}, the scope has ${have}` });
      }
    }
  }

  // Peer ranges elsewhere in the scope must accept every planned version. First-party
  // peers are floors fixed at `^<root pin>` (scripts/check-first-party-peer-floors.mjs),
  // so they move with the pin instead.
  const peerUpdates = [];
  for (const file of manifests) {
    const pkg = JSON.parse(readFileSync(path.join(root, file), "utf8"));
    for (const [name, range] of Object.entries(pkg.peerDependencies ?? {})) {
      const planned = updates.filter((x) => x.name === name && wsOfUpdate(x) === workspaceFor(file));
      if (!planned.length) continue;
      if (group === "zudo") {
        const pin = bareTarget(planned.find((u) => u.file === "package.json") ?? planned[0]);
        if (range === `^${pin}`) continue;
        if (/^\^\d+\.\d+\.\d+$/.test(range)) {
          peerUpdates.push({ file, field: "peerDependencies", name, from: range, to: `^${pin}`, level: level(range.slice(1), pin), reason: "peer floor follows the pin" });
        } else {
          decisions.push({ file, name, from: range, available: `^${pin}`, reason: "peer range is not a plain floor; move it by hand" });
        }
        continue;
      }
      for (const u of planned) {
        const version = u.to.replace(/^npm:.+@/, "").replace(/^[\^~]/, "");
        if (!satisfies(version, range, { includePrerelease: true })) errors.push({ name, file, error: `peer range ${range} does not accept ${version}` });
      }
    }
  }
  updates.push(...peerUpdates);

  // Version-pinned age exclusions (native binaries, slugify) follow a first-party bump.
  const exclusionMoves = [];
  if (group === "zudo") {
    // A scope only edits the workspace files its own manifests install with.
    const wsFiles = [...new Set(manifests.map(workspaceFor))];
    const bumps = updates.map((u) => ({ name: u.name, from: u.from, to: u.to }));
    for (const wsFile of wsFiles) {
      const list = parseWorkspaceYaml(readFileSync(path.join(root, wsFile), "utf8")).lists.minimumReleaseAgeExclude ?? [];
      for (const entry of list) {
        const at = entry.lastIndexOf("@");
        if (at <= 0) continue;
        const name = entry.slice(0, at);
        const version = entry.slice(at + 1);
        // An exact package bump wins over a family prefix (zfb-md-wasm over zfb);
        // the prefix covers native binaries and slugify that are not dependencies.
        const exact = bumps.find((b) => b.name === name && b.from === version);
        const family = bumps
          .filter((b) => b.from === version && name.startsWith(`${b.name}-`))
          .sort((x, y) => y.name.length - x.name.length)[0];
        const bump = exact ?? (bumps.some((b) => b.name === name) ? null : family);
        if (bump) exclusionMoves.push({ file: wsFile, from: entry, to: `${name}@${bump.to}` });
      }
    }
  }

  return {
    scope,
    group,
    only,
    minimumReleaseAgeMinutes: group === "zudo" ? 0 : MIN_RELEASE_AGE_MINUTES,
    updates,
    exclusionMoves,
    decisions,
    kept,
    errors: errors.sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function comparable(plan) {
  return JSON.stringify({
    scope: plan.scope,
    group: plan.group,
    only: plan.only ?? [],
    updates: plan.updates,
    exclusionMoves: plan.exclusionMoves ?? [],
  });
}

// Rewrites `name: from` only inside the target catalog block (`catalog:` or
// `catalogs:` -> `<name>:`), never in overrides or other maps.
function replaceCatalogEntry(text, u) {
  const lines = text.split("\n");
  const [top, sub] = u.field.split(".");
  let start = lines.findIndex((l) => l.replace(/\s+#.*$/, "") === `${top}:`);
  let indent = 0;
  if (start >= 0 && sub) {
    const rel = lines.slice(start + 1).findIndex((l) => new RegExp(`^(\\s+)['"]?${sub}['"]?:\\s*$`).test(l));
    start = rel < 0 ? -1 : start + 1 + rel;
    indent = start < 0 ? 0 : /^(\s*)/.exec(lines[start])[1].length;
  }
  if (start < 0) throw new Error(`${u.file} has no ${u.field} block`);
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
  const re = new RegExp(`^(\\s+['"]?${esc(u.name)}['"]?:\\s*)(['"]?)${esc(u.from)}\\2[ \\t]*$`);
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() && /^(\s*)/.exec(line)[1].length <= indent) break;
    if (re.test(line)) {
      lines[i] = line.replace(re, `$1$2${u.to}$2`);
      return lines.join("\n");
    }
  }
  throw new Error(`${u.file} ${u.field} entry ${u.name} is no longer ${u.from}`);
}

export function renderWrites(root, plan) {
  const byFile = new Map();
  for (const u of plan.updates) {
    if (!byFile.has(u.file)) byFile.set(u.file, readFileSync(path.join(root, u.file), "utf8"));
    let text = byFile.get(u.file);
    if (u.file.endsWith(".json")) {
      const json = JSON.parse(text);
      if (json[u.field]?.[u.name] !== u.from) throw new Error(`${u.file} ${u.field}.${u.name} is no longer ${u.from}`);
      json[u.field][u.name] = u.to;
      text = `${JSON.stringify(json, null, 2)}\n`;
    } else {
      text = replaceCatalogEntry(text, u);
    }
    byFile.set(u.file, text);
  }
  for (const m of plan.exclusionMoves ?? []) {
    if (!byFile.has(m.file)) byFile.set(m.file, readFileSync(path.join(root, m.file), "utf8"));
    const lines = byFile.get(m.file).split("\n");
    const start = lines.findIndex((l) => l.replace(/\s+#.*$/, "") === "minimumReleaseAgeExclude:");
    const re = new RegExp(`^(\\s+-\\s+)(['"]?)${m.from.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}\\2[ \\t]*$`);
    let done = false;
    for (let i = start + 1; start >= 0 && i < lines.length; i++) {
      if (lines[i].trim() && !/^\s/.test(lines[i])) break;
      if (re.test(lines[i])) {
        lines[i] = lines[i].replace(re, `$1$2${m.to}$2`);
        done = true;
        break;
      }
    }
    if (!done) throw new Error(`${m.file} minimumReleaseAgeExclude entry ${m.from} not found`);
    byFile.set(m.file, lines.join("\n"));
  }
  return byFile;
}

const KNOWN_FLAGS = new Set(["scope", "group", "only", "json", "plan", "root", "registry-fixture", "now"]);

// Exit codes are set, not forced, so piped --json output is flushed completely.
async function main() {
  const { flags, positional } = parseArgs(process.argv.slice(2));
  const cmd = positional[0] ?? "plan";
  const unknown = Object.keys(flags).filter((f) => !KNOWN_FLAGS.has(f));
  if (unknown.length) {
    console.error(`deps: unknown option ${unknown.map((f) => `--${f}`).join(", ")}; apply is the subcommand \`apply --plan <file>\``);
    return void (process.exitCode = 2);
  }
  const root = flags.root ? path.resolve(flags.root) : REPO_ROOT;
  const registry = flags["registry-fixture"] ? fixtureRegistry(path.resolve(flags["registry-fixture"])) : httpRegistry();
  const now = flags.now ? Date.parse(flags.now) : Date.now();
  if (cmd !== "plan" && cmd !== "apply") {
    console.error("usage: deps.mjs plan|apply [--scope root|deploy|fixtures] [--group third-party|zudo] [--only <name>[,<name>...]] [--json] [--plan <file>] [<name>...]");
    return void (process.exitCode = 2);
  }
  let reviewed = null;
  if (cmd === "apply") {
    if (typeof flags.plan !== "string") {
      console.error("deps: apply needs --plan <file> from a reviewed `plan --json` run");
      return void (process.exitCode = 2);
    }
    reviewed = JSON.parse(readFileSync(path.resolve(flags.plan), "utf8"));
  }
  const scope = reviewed?.scope ?? flags.scope ?? "root";
  const group = reviewed?.group ?? flags.group ?? "third-party";
  if ("only" in flags && (typeof flags.only !== "string" || !flags.only.split(",").some((n) => n.trim()))) {
    console.error("deps: --only needs a package name (real package or installed key), e.g. --only @takazudo/zudo-doc");
    return void (process.exitCode = 2);
  }
  if (reviewed && ("only" in flags || positional.length > 1)) {
    console.error("deps: apply takes the package filter from the reviewed plan; do not pass --only or names");
    return void (process.exitCode = 2);
  }
  // --only (comma-separated) and positional names combine; each matches the real
  // package or the installed key, so catalog and npm: aliases keep working.
  const onlyFlag = typeof flags.only === "string" ? flags.only.split(",").map((n) => n.trim()).filter(Boolean) : [];
  const only = reviewed ? reviewed.only ?? [] : [...new Set([...onlyFlag, ...positional.slice(1)])];
  const plan = await buildPlan({ root, scope, group, only, registry, now });

  if (cmd === "plan") {
    if (flags.json) console.log(JSON.stringify(plan, null, 2));
    else {
      console.log(`deps plan: scope=${scope} group=${group} (dry run, nothing written)`);
      for (const u of plan.updates) console.log(`  update ${u.name} ${u.from} -> ${u.to} (${u.level}) in ${u.file}`);
      for (const m of plan.exclusionMoves) console.log(`  age exclusion ${m.from} -> ${m.to} in ${m.file}`);
      for (const d of plan.decisions) console.log(`  decide ${d.name} ${d.from} -> ${d.available}: ${d.reason} (${d.file})`);
      for (const e of plan.errors) console.log(`  error  ${e.name}: ${e.error}`);
      console.log(`  ${plan.updates.length} updates, ${plan.decisions.length} decisions, ${plan.kept.length} kept, ${plan.errors.length} errors`);
    }
    return void (process.exitCode = plan.errors.length ? 1 : 0);
  }

  if (plan.errors.length) {
    console.error(`deps apply: ${plan.errors.length} resolution errors; nothing written`);
    for (const e of plan.errors) console.error(`  ${e.name}: ${e.error}`);
    return void (process.exitCode = 1);
  }
  if (comparable(plan) !== comparable(reviewed)) {
    console.error("deps apply: resolution differs from the reviewed plan; nothing written. Re-run plan and review it again.");
    return void (process.exitCode = 1);
  }
  let writes;
  try {
    writes = renderWrites(root, plan);
  } catch (err) {
    console.error(`deps apply: ${err.message}; nothing written`);
    return void (process.exitCode = 1);
  }
  for (const [file, text] of writes) writeFileSync(path.join(root, file), text);
  console.log(`deps apply: wrote ${writes.size} files. Run pnpm install for each touched root and review the lock diff.`);
}

if (isMain(import.meta.url)) await main();
