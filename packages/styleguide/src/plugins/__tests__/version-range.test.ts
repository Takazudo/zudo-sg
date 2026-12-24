import { describe, expect, it } from "vitest";
import { parseRange } from "../version-range.js";

describe("parseRange", () => {
  it.each([
    ["1.5.2", ["1.5.2"], ["1.5.1", "1.5.3", "2.5.2"]],
    ["^1.5.2", ["1.5.2", "1.5.10", "1.6.0"], ["1.5.1", "1.4.9", "2.0.0", "0.9.9"]],
    ["^0.20.1", ["0.20.1", "0.20.4"], ["0.20.0", "0.21.0", "1.0.0"]],
    ["^0.0.3", ["0.0.3"], ["0.0.4", "0.1.0"]],
    ["^6", ["6.0.0", "6.44.3"], ["5.9.9", "7.0.0"]],
    ["^0", ["0.0.0", "0.20.1"], ["1.0.0"]],
    ["~6.7.1", ["6.7.1", "6.7.6"], ["6.7.0", "6.8.0", "7.7.1"]],
    ["~6.7", ["6.7.0", "6.7.6"], ["6.6.9", "6.8.0"]],
    ["~6", ["6.0.0", "6.44.3"], ["7.0.0"]],
    [">=6.7.1", ["6.7.1", "6.8.0", "7.0.0"], ["6.7.0", "5.9.9"]],
    [">= 6.7.1", ["6.7.1"], ["6.7.0"]],
    ["6.7", ["6.7.0", "6.7.6"], ["6.8.0"]],
    ["*", ["0.0.1", "6.7.6"], []],
    ["", ["6.7.6"], []],
    ["^5.0.0 || ^6.7.0", ["5.1.0", "6.7.6"], ["6.6.0", "7.0.0"]],
    ["1.5.2||1.5.7", ["1.5.2", "1.5.7"], ["1.5.3"]],
  ])("reads %j", (range, inside, outside) => {
    const accepts = parseRange(range)!;
    expect(inside.filter((version) => !accepts(version))).toEqual([]);
    expect(outside.filter((version) => accepts(version))).toEqual([]);
  });

  it.each(["catalog:", "workspace:*", "npm:@lezer/common@1.5.2", "latest", ">=6.0.0 <7.0.0", "6.x", "^6.0.0-beta.1", "^5.0.0 || next"])(
    "reports %j as unreadable",
    (range) => {
      expect(parseRange(range)).toBeUndefined();
    },
  );

  it("never accepts a prerelease version", () => {
    expect(parseRange("^6.7.0")!("6.7.1-beta.1")).toBe(false);
    expect(parseRange("*")!("6.7.1-beta.1")).toBe(false);
  });
});
