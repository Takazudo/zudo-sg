// The `zudo-sg` CLI's host config — `zudo-sg.config.mjs` at the host
// project root (ADR docs/adr/styleguide-engine.md decision 10). Every path
// field is project-root-relative (resolved against `projectRoot`, not this
// package's own location — see host-paths.ts).

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { HostTokensSpec, TokenManifestMode } from "../token-spec.js";

export type { TokenManifestMode, TokenVariant, TokenCategory, HostTokensSpec, HostTokenGroupSpec, HostTokenSpec, TokenPreview, TokenControl, GeneratedTokenGroups, GeneratedTokenGroup } from "../token-spec.js";

/** One corpus of `*.stories.tsx` files the registry codegen discovers. */
export interface ZudoSgComponentsRoot {
  /** Project-root-relative directory to scan, e.g. "packages/demo-ui/src". */
  dir: string;
  /** Package-scoped import specifier prefix for files under `dir`, e.g. "@zudo-sg/demo-ui/src". */
  importBase: string;
}

export interface ZudoSgTokensConfig {
  /**
   * `[tokensCssPath, colorsCssPath]` — project-root-relative. Position is
   * significant: index 0 feeds spacing/font/size tokens, index 1 feeds the
   * palette + semantic color tokens (see token-manifest/ui-token-manifest.ts).
   */
  cssFiles: [string, string];
  /** Project-root-relative output path for the generated manifest. */
  manifestOut: string;
  /** Ordered host token vocabulary; omitted retains the bundled demo vocabulary. */
  mode?: TokenManifestMode;
  spec?: HostTokensSpec;
}

export interface ZudoSgConfig {
  componentsRoots: ZudoSgComponentsRoot[];
  /** Project-root-relative output path for the generated story registry. */
  registryOut: string;
  /**
   * Category display order. Categories not listed here are still valid —
   * they sort in alphabetically after these (see registry/registry.ts's
   * `computeCategoryOrder`).
   */
  categoryOrder: string[];
  /** npm package name components are imported from in generated usage snippets and catalog labels. */
  uiPackageName?: string;
  /**
   * Project-root-relative path to the barrel file `new-component` inserts an
   * export into, or `null` for a project with no barrel-file convention.
   */
  barrelIndex: string | null;
  /**
   * Design-token manifest inputs for `gen-token-manifest` and the `/tokens`
   * dashboards. Omitted → `gen-token-manifest` exits with an error and the
   * `/tokens` route renders an empty state.
   */
  tokens?: ZudoSgTokensConfig;
  /** Project-root-relative path to the host's preview stylesheet entry. */
  previewStyles: string;
  previewCssUrl?: string;
  routes?: Record<string, string>;
  catalog?: { title?: string; intro?: string };
}

const DEFAULT_CONFIG_FILE = "zudo-sg.config.mjs";

/** A problem with the host's `zudo-sg.config.mjs` the user can fix. */
export class ZudoSgConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ZudoSgConfigError";
  }
}

/**
 * Loads and returns the host's `zudo-sg.config.mjs` default export.
 * `configFile` is project-root-relative (defaults to `zudo-sg.config.mjs`).
 */
export async function loadZudoSgConfig(
  projectRoot: string,
  configFile: string = DEFAULT_CONFIG_FILE,
): Promise<ZudoSgConfig> {
  const abs = resolve(projectRoot, configFile);
  if (!existsSync(abs)) {
    throw new ZudoSgConfigError(
      `[zudo-sg] ${configFile} not found in ${projectRoot}. Run zudo-sg from the project root that contains ${configFile}.`,
    );
  }
  const mod = (await import(pathToFileURL(abs).href)) as { default: ZudoSgConfig };
  if (!mod.default || typeof mod.default !== "object") {
    throw new ZudoSgConfigError(`[zudo-sg] ${configFile} must have a default export (see ZudoSgConfig).`);
  }
  return mod.default;
}

/** Fields a CLI command reads; checked before the command runs so a bad config fails with a clear message. */
export type ZudoSgConfigField = "componentsRoots" | "registryOut" | "categoryOrder" | "barrelIndex";

export function assertConfigFields(
  config: ZudoSgConfig,
  fields: readonly ZudoSgConfigField[],
  configFile: string = DEFAULT_CONFIG_FILE,
): void {
  const problems: string[] = [];
  const raw = config as unknown as Record<string, unknown>;
  for (const field of fields) {
    const value = raw[field];
    switch (field) {
      case "componentsRoots":
        if (
          !Array.isArray(value) ||
          value.some(
            (root) =>
              !root ||
              typeof (root as ZudoSgComponentsRoot).dir !== "string" ||
              typeof (root as ZudoSgComponentsRoot).importBase !== "string",
          )
        ) {
          problems.push("componentsRoots must be an array of { dir: string, importBase: string }");
        }
        break;
      case "registryOut":
        if (typeof value !== "string" || value === "") problems.push("registryOut must be a non-empty string");
        break;
      case "categoryOrder":
        if (value !== undefined && (!Array.isArray(value) || value.some((c) => typeof c !== "string"))) {
          problems.push("categoryOrder must be an array of strings");
        }
        break;
      case "barrelIndex":
        if (value !== undefined && value !== null && typeof value !== "string") {
          problems.push("barrelIndex must be a string or null");
        }
        break;
    }
  }
  if (problems.length > 0) {
    throw new ZudoSgConfigError(`[zudo-sg] Invalid ${configFile}:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  }
}
