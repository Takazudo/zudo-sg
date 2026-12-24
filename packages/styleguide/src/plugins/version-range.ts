// The part of npm's range syntax that CodeMirror and Lezer packages and their
// hosts normally use: exact versions, `^`, `~`, `>=`, `*` and `||`. Anything
// else is reported as unreadable instead of being guessed at.

type VersionTest = (version: string) => boolean;

function parseComparator(text: string): VersionTest | undefined {
  if (text === "*" || text === "") return () => true;
  const match = /^(\^|~|>=)?\s*(\d+)(?:\.(\d+))?(?:\.(\d+))?$/u.exec(text);
  if (!match) return undefined;

  const [, operator, ...parts] = match;
  const wanted = parts.filter((part) => part !== undefined).map(Number);

  // How many leading numbers must stay the same: `^1.2.3` fixes one, `^0.2.3`
  // two, `~1.2.3` two, and an exact version all of them.
  let fixed = wanted.length;
  if (operator === ">=") fixed = 0;
  else if (operator === "~") fixed = Math.min(wanted.length, 2);
  else if (operator === "^") fixed = wanted.findIndex((part) => part > 0) + 1 || wanted.length;

  return (version) => {
    const actual = version.split(".").map(Number);
    for (const [index, part] of wanted.entries()) {
      const difference = (actual[index] ?? 0) - part;
      if (difference !== 0) return difference > 0 && index >= fixed;
    }
    return true;
  };
}

/**
 * Returns a test for `range`, or `undefined` when the range is unreadable.
 * Prerelease versions never pass, as npm rejects them for an ordinary range.
 */
export function parseRange(range: string): VersionTest | undefined {
  const tests: VersionTest[] = [];
  for (const part of range.split("||")) {
    const test = parseComparator(part.trim());
    if (!test) return undefined;
    tests.push(test);
  }
  return (version) => /^\d+\.\d+\.\d+$/u.test(version) && tests.some((test) => test(version));
}
