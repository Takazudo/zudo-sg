#!/usr/bin/env node
import { runZudoSgCli } from "../dist/cli/bin.js";

runZudoSgCli(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    console.error(`zudo-sg: ${err instanceof Error ? err.message : String(err)}`);
    process.exitCode = 1;
  },
);
