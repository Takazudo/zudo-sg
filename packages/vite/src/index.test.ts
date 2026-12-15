// @vitest-environment node
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  symlinkSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { generateCatalog } from "./index.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "sg-vite-test-"));
  writeFileSync(
    join(root, "button.stories.tsx"),
    `
    import { Button } from "@/Button";
    throw new Error("Browser-only module");
    export default defineStory({title:"Controls/Button", component:Button});
    export const Primary = {props:{label:"</script>"}};
    export const Disabled = {props:{disabled:true}};
  `,
  );
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function options() {
  return {
    root,
    catalogRoot: join(root, "catalog"),
    stories: "*.stories.tsx",
    styles: ["theme.css"],
  };
}

it.each(["/", "/styleguide/"])(
  "generates separate data and executable entries under %s",
  (base) => {
    const opts = { ...options(), base };
    const { manifest } = generateCatalog(opts, { width: 640, height: 420 });
    const read = (file: string) => readFileSync(join(opts.catalogRoot, file), "utf8");
    const loaders = read(".zudo-sg/frame/entry.js");
    const data = read("src/story-descriptors.ts");
    expect(read(".zudo-sg/base.ts")).toContain(JSON.stringify(base));
    expect(read(".zudo-sg/frame/index.html")).not.toContain("Browser-only");
    expect(loaders).toContain('import "../../../theme.css";');
    expect(data).not.toContain("() => import");
    expect(manifest).toHaveLength(2);
    for (const { loader, capture } of manifest) {
      expect(loaders).toContain(
        `${JSON.stringify(loader.key)}: () => import("../../../button.stories.tsx")`,
      );
      expect(data).toContain(JSON.stringify(loader.key));
      expect(capture).toMatchObject({ kind: "image", key: loader.key, width: 640, height: 420 });
    }
    renameSync(join(root, "button.stories.tsx"), join(root, "renamed.stories.tsx"));
    generateCatalog(opts);
    expect(read(".zudo-sg/frame/entry.js")).toContain("renamed.stories.tsx");
    expect(read("src/story-descriptors.ts")).not.toContain("button.stories.tsx");
  },
);

it("rejects unsafe bases and preserves hand-authored descriptors", () => {
  const opts = options();
  expect(() => generateCatalog({ ...opts, base: "/../" })).toThrow(/Invalid catalog base/);
  generateCatalog(opts);
  const file = join(opts.catalogRoot, "src/story-descriptors.ts");
  writeFileSync(file, "export default [];");
  expect(() => generateCatalog(opts)).toThrow(/Refusing to overwrite/);
  expect(readFileSync(file, "utf8")).toEqual("export default [];");
});

it("rejects generated files and directories redirected by links", () => {
  const opts = options();
  const target = join(root, "outside.ts");
  mkdirSync(join(opts.catalogRoot, "src"), { recursive: true });
  symlinkSync(target, join(opts.catalogRoot, "src/story-descriptors.ts"));
  expect(() => generateCatalog(opts)).toThrow(/symlink/);
  expect(existsSync(target)).toBe(false);

  const alternate = join(root, "second");
  mkdirSync(alternate);
  symlinkSync(root, join(alternate, ".zudo-sg"), "dir");
  expect(() => generateCatalog({ ...opts, catalogRoot: alternate })).toThrow(/symlink/);
  expect(existsSync(join(root, "base.ts"))).toBe(false);
});
