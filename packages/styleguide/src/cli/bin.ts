// `zudo-sg` CLI dispatcher — `bin/zudo-sg.js` (the package's `bin` entry)
// imports and calls `runZudoSgCli`. Commands (ADR docs/adr/styleguide-engine.md
// decision 10): `gen-registry [--check]`, `new-component <name> --category
// <c> [--nested] [--skip-barrel]`, `gen-token-manifest [--check]`.

import { createRequire } from "node:module";
import { assertConfigFields, loadZudoSgConfig, ZudoSgConfigError } from "./config.js";
import { SgRegistryDriftError, runGenRegistry } from "./registry/gen-registry.js";
import { parseArgs, printNewComponentUsage, runNewComponent } from "./scaffold/new-component.js";
import { runGenTokenManifest, TokenManifestDriftError, TokensConfigMissingError } from "./token-manifest/gen-token-manifest.js";

export type { ZudoSgConfig, ZudoSgComponentsRoot, ZudoSgTokensConfig } from "./config.js";

const USAGE = `Usage: zudo-sg <command> [options]

Commands:
  gen-registry [--check]        Generate the story registry (--check: fail on drift)
  new-component <name> --category <c> [--nested] [--skip-barrel]
                                Scaffold a component, its story and test
  gen-token-manifest [--check]  Generate the design-token manifest (--check: fail on drift)

Options:
  -h, --help     Show this help
  -v, --version  Show the installed version

Reads zudo-sg.config.mjs from the current directory. Set DEBUG=zudo-sg for stack traces.
`;

function packageVersion(): string {
  // Same relative path from src/cli/ and dist/cli/.
  const pkg = createRequire(import.meta.url)("../../package.json") as { version: string };
  return pkg.version;
}

/** Returns an error message for arguments a `[--check]`-only command does not accept, or null. */
function checkOnlyArgsError(command: string, rest: string[]): string | null {
  const extra = rest.filter((arg) => arg !== "--check");
  if (extra.length === 0) return null;
  return `zudo-sg ${command}: unexpected argument${extra.length > 1 ? "s" : ""} ${extra.map((a) => `"${a}"`).join(", ")}. Usage: zudo-sg ${command} [--check]`;
}

export async function runZudoSgCli(argv: string[], projectRoot: string = process.cwd()): Promise<number> {
  try {
    return await dispatch(argv, projectRoot);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(message.startsWith("[zudo-sg]") || message.startsWith("zudo-sg") ? message : `zudo-sg: ${message}`);
    if (!(err instanceof ZudoSgConfigError) && /\bzudo-sg\b/.test(process.env.DEBUG ?? "") && err instanceof Error && err.stack) {
      console.error(err.stack);
    }
    return 1;
  }
}

async function dispatch(argv: string[], projectRoot: string): Promise<number> {
  const [command, ...rest] = argv;

  if (!command) {
    console.error(USAGE);
    return 1;
  }

  switch (command) {
    case "-h":
    case "--help":
    case "help":
      console.log(USAGE);
      return 0;

    case "-v":
    case "--version":
      console.log(packageVersion());
      return 0;

    case "gen-registry": {
      const argsError = checkOnlyArgsError(command, rest);
      if (argsError) {
        console.error(argsError);
        return 1;
      }
      const check = rest.includes("--check");
      const config = await loadZudoSgConfig(projectRoot);
      assertConfigFields(config, ["componentsRoots", "registryOut", "categoryOrder"]);
      try {
        const result = runGenRegistry(projectRoot, config, { check });
        if (check) {
          console.log(`OK — sg-registry is up to date (${result.entryCount} stories).`);
        } else if (result.changed.length === 0) {
          console.log(`sg-registry already up to date (${result.entryCount} stories); no change.`);
        } else {
          for (const path of result.changed) console.log(`Wrote generated block to ${path}.`);
        }
        return 0;
      } catch (err) {
        if (err instanceof SgRegistryDriftError) {
          console.error(err.message);
          return 1;
        }
        throw err;
      }
    }

    case "new-component": {
      const parsed = parseArgs(rest);
      const config = await loadZudoSgConfig(projectRoot);
      assertConfigFields(config, ["componentsRoots", "registryOut", "categoryOrder", "barrelIndex"]);
      if (parsed.unknown && parsed.unknown.length > 0) {
        console.error(`zudo-sg new-component: unexpected argument${parsed.unknown.length > 1 ? "s" : ""} ${parsed.unknown.map((a) => `"${a}"`).join(", ")}`);
        printNewComponentUsage(config.categoryOrder ?? [], config.barrelIndex ?? null);
        return 1;
      }
      return runNewComponent(projectRoot, config, parsed);
    }

    case "gen-token-manifest": {
      const argsError = checkOnlyArgsError(command, rest);
      if (argsError) {
        console.error(argsError);
        return 1;
      }
      const check = rest.includes("--check");
      const config = await loadZudoSgConfig(projectRoot);
      try {
        const result = runGenTokenManifest(projectRoot, config, { check });
        if (check) {
          console.log(`OK — token manifest is up to date (${result.tokenCount} entries).`);
        } else if (!result.changed) {
          console.log(`Token manifest already up to date (${result.tokenCount} entries); no change.`);
        } else {
          console.log(`Wrote ${result.manifestOut} (${result.tokenCount} entries).`);
        }
        return 0;
      } catch (err) {
        if (err instanceof TokenManifestDriftError || err instanceof TokensConfigMissingError) {
          console.error(err.message);
          return 1;
        }
        throw err;
      }
    }

    default:
      console.error(`zudo-sg: unknown command "${command}"\n\n${USAGE}`);
      return 1;
  }
}
