// Reads npm's version ranges. Hyphen ranges, prereleases and other specifiers,
// such as `npm:` or `file:`, are reported as unreadable instead of guessed at.

type VersionTest = (version: string) => boolean;

/** Reads one comparator, such as `^1.2.3`, `>=1.2`, `1.x` or `*`. */
function parseComparator(text: string): VersionTest | undefined {
  const match = /^(\^|~|[<>]=?|=)?(\d+|[x*])(?:\.(\d+|[x*]))?(?:\.(\d+|[x*]))?$/iu.exec(text);
  if (!match) return undefined;
  const [, operator = "=", ...parts] = match;
  const open = parts.findIndex((part) => !/^\d+$/u.test(part ?? "x"));
  const wanted = (open < 0 ? parts : parts.slice(0, open)).map(Number);

  /** Compares only the numbers that the range names, so `1.2.9` equals `1.2`. */
  const compare = (version: string, length = wanted.length): number => {
    const actual = version.split(".").map(Number);
    const differences = wanted.slice(0, length).map((part, index) => (actual[index] ?? 0) - part);
    return differences.find((difference) => difference !== 0) ?? 0;
  };
  switch (operator) {
    case "=":
      return (version) => compare(version) === 0;
    case ">":
      return (version) => compare(version) > 0;
    case ">=":
      return (version) => compare(version) >= 0;
    case "<":
      return (version) => compare(version) < 0;
    case "<=":
      return (version) => compare(version) <= 0;
  }
  // `~` keeps the first two numbers, and `^` everything up to the first one that is not zero.
  const kept = operator === "~" ? 2 : wanted.findIndex((part) => part > 0) + 1 || wanted.length;
  return (version) => compare(version) >= 0 && compare(version, kept) === 0;
}

/**
 * Returns a test for `range`, or `undefined` when the range is unreadable.
 * Prerelease versions never pass, as npm rejects them for an ordinary range.
 */
export function parseRange(range: string): VersionTest | undefined {
  const alternatives: VersionTest[][] = [];
  for (const alternative of range.split("||")) {
    const comparators = alternative.trim().replaceAll(/([\^~<>=])\s+/gu, "$1").split(/\s+/u);
    const tests = comparators.map((comparator) => parseComparator(comparator || "*"));
    if (!tests.every((test) => test !== undefined)) return undefined;
    alternatives.push(tests);
  }
  return (version) =>
    /^\d+\.\d+\.\d+$/u.test(version) && alternatives.some((tests) => tests.every((test) => test(version)));
}
