// @vitest-environment node
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  formatNextSteps,
  installDependencies,
  parseArgs,
  run,
  validateProjectName,
  VERSION,
} from "../index.js";

const fixtureUrl = new URL("./fixtures/", import.meta.url);
const fixtureDir =
  fixtureUrl.protocol === "file:"
    ? fileURLToPath(fixtureUrl)
    : join(process.cwd(), "packages/create-zudo-sg/src/__tests__/fixtures");
const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map((directory) =>
      rm(directory, { recursive: true, force: true }),
    ),
  );
});

describe("parseArgs", () => {
  it("parses the destination and supported flags", () => {
    expect(
      parseArgs(["my-styleguide", "--name", "custom-name", "--install", "--yes"]),
    ).toEqual({
      destination: "my-styleguide",
      name: "custom-name",
      install: true,
      yes: true,
    });
  });

  it("supports the explicit no-install spelling", () => {
    expect(parseArgs(["my-styleguide", "--no-install"])).toEqual({
      destination: "my-styleguide",
      install: false,
    });
  });

  it("restricts the template to bundled names", () => {
    expect(parseArgs(["demo", "--template", "astro-react"]).template).toBe("astro-react");
    expect(() => parseArgs(["demo", "--template", "../demo"])).toThrow(/--template/);
  });

  it("rejects more than one project directory", () => {
    expect(() => parseArgs(["one", "two"])).toThrow(/at most one project directory/);
  });
});

describe("validateProjectName", () => {
  it.each(["styleguide", "styleguide-2", "@zudo/styleguide"]) (
    "accepts %s",
    (name) => expect(validateProjectName(name)).toBeNull(),
  );

  it.each(["Styleguide", "-styleguide", "style guide", "@scope", "node_modules"])(
    "rejects %s",
    (name) => expect(validateProjectName(name)).not.toBeNull(),
  );
});

describe("run", () => {
  it("prints Astro commands and refuses to overwrite an existing project", async () => {
    const cwd = await mkdtemp(join(tmpdir(), "create-zudo-sg-astro-"));
    temporaryDirectories.push(cwd);
    const output: string[] = [];
    const options = {
      argv: ["journal", "--template", "astro-react", "--no-install"],
      cwd,
      output: (message: string) => output.push(message),
      templateDir: fixtureDir,
    };
    await run(options);
    expect(output.at(-1)).toContain("pnpm dev:website");
    expect(output.at(-1)).not.toContain("gen-registry");
    await expect(run(options)).rejects.toThrow(/not empty/);
  });

  it("scaffolds with no install by default and prints the exact next steps", async () => {
    const root = await mkdtemp(join(tmpdir(), "create-zudo-sg-cli-"));
    temporaryDirectories.push(root);
    const output: string[] = [];

    await run({
      argv: ["generated", "--yes"],
      cwd: root,
      output: (message) => output.push(message),
      templateDir: fixtureDir,
    });

    expect(output.at(-1)).toBe(formatNextSteps("generated"));
  });

  it("prints the published package version", async () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    const output: string[] = [];
    await run({ argv: ["--version"], output: (message) => output.push(message) });
    expect(VERSION).toBe(pkg.version);
    expect(output).toEqual([pkg.version]);
  });

  it("suggests --name when the directory name is not a valid package name", async () => {
    const root = await mkdtemp(join(tmpdir(), "create-zudo-sg-name-"));
    temporaryDirectories.push(root);
    await expect(
      run({ argv: ["MyStyleguide", "--yes"], cwd: root, output: () => {}, templateDir: fixtureDir }),
    ).rejects.toThrow(/taken from the directory name.*--name <pkg-name>/);
  });

  it("reports progress and leaves pnpm install out of the next steps after --install", async () => {
    const root = await mkdtemp(join(tmpdir(), "create-zudo-sg-install-"));
    temporaryDirectories.push(root);
    const output: string[] = [];
    const installed: string[] = [];

    await run({
      argv: ["generated", "--install", "--yes"],
      cwd: root,
      output: (message) => output.push(message),
      templateDir: fixtureDir,
      install: (dir) => void installed.push(dir),
    });

    expect(installed).toEqual([join(root, "generated")]);
    expect(output.slice(0, 2)).toEqual(["Created generated", "Installing dependencies with pnpm..."]);
    expect(output.at(-1)).toBe(formatNextSteps("generated", { installed: true }));
    expect(output.at(-1)).not.toContain("pnpm install");
  });
});

describe("installDependencies", () => {
  it("explains a missing pnpm and where the project was created", async () => {
    const empty = await mkdtemp(join(tmpdir(), "create-zudo-sg-nopath-"));
    temporaryDirectories.push(empty);
    const originalPath = process.env.PATH;
    process.env.PATH = empty;
    try {
      expect(() => installDependencies(empty, "my project")).toThrow(
        /pnpm was not found\. The project was created in 'my project'.*pnpm\.io\/installation/,
      );
    } finally {
      process.env.PATH = originalPath;
    }
  });
});
