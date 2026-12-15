// The REQUIRED_VERSION ranges are "^x.y.z" ranges, joined by "||". The build
// rejects other ranges, so that Makefile.ts can check them before node_modules
// is installed, without a semver library.

const caretRange =
  /^\s*\^([1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[\da-z.-]+)?\s*$/i;

// Returns the [major, minor, patch] lower bound of each "^x.y.z" range, or
// null when `range` is not supported
export function parseRequiredVersionRange(range: string) {
  const bounds: number[][] = [];
  for (const part of range.split("||")) {
    const match = caretRange.exec(part);
    if (!match) return null;
    bounds.push(match.slice(1).map(Number));
  }
  return bounds;
}

// Whether `version`, without a pre-release, satisfies the REQUIRED_VERSION
// range `range`
export function satisfiesRequiredVersionRange(version: string, range: string) {
  const bounds = parseRequiredVersionRange(range);
  if (!bounds) throw new Error(`Unsupported REQUIRED_VERSION range: ${range}`);
  const [major, minor, patch] = version.split(".").map(Number);
  return bounds.some(
    ([M, m, p]) => major === M && (minor > m || (minor === m && patch >= p))
  );
}
