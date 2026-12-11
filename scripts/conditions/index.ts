// Support for the `condition:` dependency ranges and the "conditions" field of
// package.json, ported from https://github.com/nicolo-ribaudo/yarn-plugin-conditions.
//
// - `"dep": "condition: TEST ? <if-true> : <if-false>"` installs both ranges
//   (either can be empty, to omit the dependency), and selects one at runtime
//   depending on the TEST condition. For ESM dependencies, list the exports to
//   re-export: `condition: TEST ? <if-true> : <if-false> (esm:name|default)`.
//   To make the selected package see some peer dependencies, list them:
//   `(peer:pkg-1|@scope/pkg-2)`.
// - `"conditions": { "TEST": [{ <if-true> }, { <if-false> }] }` overrides
//   package.json fields (`null` deletes a field) when packing.
//
// Packing (`pnpm pack`/`pnpm publish`) replaces both with what the conditions
// select, so that the published packages don't contain them.
//
// The conditions are declared in .pnpmfile.mjs, and their values come from the
// environment variable with the same name. `pnpm condition materialize`
// (./materialize.ts) replaces a condition with its value in package.json files.

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { listWorkspaces, pnpm } from "../utils/workspaces.ts";

export type ConditionsConfig = Record<string, { default?: boolean }>;

type PkgConditions = Record<
  string,
  [Record<string, unknown> | null, Record<string, unknown> | null]
>;

const DEPENDENCY_TYPES = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
] as const;

const PROTOCOL = "condition:";

export function hasConditionProtocol(range: unknown): range is string {
  return typeof range === "string" && range.startsWith(PROTOCOL);
}

export function parseCondition(source: string) {
  if (!source.startsWith(PROTOCOL)) {
    throw new Error(`Expected '${PROTOCOL}' at index 0 (${source})`);
  }

  let pos = PROTOCOL.length;

  skipWs();

  const test = eatRegExp(/[\w-]+/y);
  if (!test) {
    throw new Error(`Expected an identifier at index ${pos} (${source})`);
  }

  skipWs();
  expect("?");
  skipWs();

  let consequent = null;
  if (source[pos] === "(") {
    consequent = eatParenthesized().trim() || null;
  } else if (source[pos] !== ":") {
    consequent = eatRegExp(/[^(:]+/y)?.trimEnd() || null;
  }

  expect(":");
  skipWs();

  let alternate = null;
  if (pos < source.length) {
    if (source[pos] === "(" && !source.startsWith("esm:", pos + 1)) {
      alternate = eatParenthesized().trim() || null;
    } else if (source[pos] !== ":") {
      alternate = eatRegExp(/[^(#]+/y)?.trimEnd() || null;
    }
  }

  // Only meaningful for the runtime proxy packages
  let esmExports = parseList("esm");
  const peers = parseList("peer");
  if (!esmExports && peers) esmExports = parseList("esm");

  let hash = null;
  if (pos < source.length && source[pos] === "#") {
    pos++;
    hash = eatRegExp(/\w+/y);
    skipWs();
  }

  if (pos !== source.length) {
    throw new Error(`Unexpected '${source[pos]}' at index ${pos} (${source})`);
  }

  return { test, consequent, alternate, esmExports, peers, hash };

  function expect(ch: string) {
    if (source[pos] !== ch) {
      throw new Error(`Expected '${ch}' at index ${pos} (${source})`);
    }
    pos++;
  }

  function skipWs() {
    eatRegExp(/\s*/y);
  }

  function eatRegExp(re: RegExp) {
    re.lastIndex = pos;
    const match = re.exec(source);
    if (!match) return null;
    pos += match[0].length;
    return match[0];
  }

  function eatParenthesized() {
    expect("(");
    let depth = 1;
    let contents = "";
    while (depth) {
      if (pos === source.length) {
        throw new Error(`Expected ')' at index ${pos} (${source})`);
      }
      const ch = source[pos];
      if (ch === "(") depth++;
      if (ch === ")") depth--;
      if (ch !== ")" || depth > 0) contents += ch;
      pos++;
    }
    skipWs();
    return contents;
  }

  function parseList(prefix: string) {
    if (pos < source.length && source.startsWith(`(${prefix}:`, pos)) {
      const items = eatParenthesized()
        .slice(prefix.length + 1)
        .trim();
      if (items) return items.split("|").map(s => s.trim());
    }
    return null;
  }
}

export function assertKnownCondition(config: ConditionsConfig, test: string) {
  if (!Object.hasOwn(config, test)) {
    throw new Error(
      `Unknown condition: ${test}. You must add it to .pnpmfile.mjs.`
    );
  }
}

export function evaluateCondition(config: ConditionsConfig, test: string) {
  assertKnownCondition(config, test);
  const value = process.env[test];
  // Environment variables are strings, so treat "false" and "0" as false
  const bool = value && value !== "false" && value !== "0";
  return !!(bool ?? config[test].default ?? false);
}

/**
 * Replaces the `condition:` ranges of the given manifest with the ranges that
 * the conditions select. If `fields` is true, also applies the "conditions"
 * field. If `only` is given, only that condition is replaced, with `value`.
 *
 * Returns whether the manifest changed.
 */
export function materializeManifest(
  manifest: Record<string, any>,
  config: ConditionsConfig,
  {
    fields = false,
    only,
    value,
  }: { fields?: boolean; only?: string; value?: boolean } = {}
) {
  let changed = false;
  const evaluate = (test: string) => {
    assertKnownCondition(config, test);
    return only === undefined ? evaluateCondition(config, test) : value!;
  };

  for (const type of DEPENDENCY_TYPES) {
    const deps = manifest[type];
    if (!deps) continue;
    for (const [name, range] of Object.entries(deps)) {
      if (!hasConditionProtocol(range)) continue;
      const { test, consequent, alternate } = parseCondition(range);
      if (only !== undefined && test !== only) continue;

      const selected = evaluate(test) ? consequent : alternate;
      if (selected) deps[name] = selected;
      else delete deps[name];
      changed = true;
    }
  }

  if (fields && manifest.conditions) {
    const conditions: PkgConditions = manifest.conditions;
    for (const [test, [consequent, alternate]] of Object.entries(conditions)) {
      if (only !== undefined && test !== only) continue;
      const props = evaluate(test) ? consequent : alternate;
      for (const [key, value] of Object.entries(props ?? {})) {
        if (value === null) delete manifest[key];
        else manifest[key] = value;
      }
      delete conditions[test];
    }
    if (Object.keys(conditions).length === 0) delete manifest.conditions;
    changed = true;
  }

  return changed;
}

/**
 * Resolves a `catalog:` or `catalog:<name>` range. pnpm only replaces the
 * ranges written in package.json files, not the ones in the conditions.
 */
function resolveCatalog(name: string, range: string, cwd: string) {
  const catalog = range.slice("catalog:".length) || "default";
  // Bracket keys, since names contain "@", "/" and "."
  const key =
    catalog === "default"
      ? `catalog['${name}']`
      : `catalogs['${catalog}']['${name}']`;
  const resolved = pnpm(["config", "get", key], cwd).trim();
  if (!resolved || resolved === "undefined") {
    throw new Error(`No "${name}" in the "${catalog}" catalog, for "${range}"`);
  }
  return resolved;
}

const workspaceVersions = new Map<string, Map<string | null, string | null>>();

/**
 * Replaces a `workspace:` range with the range to publish, like pnpm does for
 * the ranges written in package.json files.
 */
function resolveWorkspaceRange(name: string, range: string, cwd: string) {
  let versions = workspaceVersions.get(cwd);
  if (!versions) {
    versions = new Map(listWorkspaces(cwd).map(ws => [ws.name, ws.version]));
    workspaceVersions.set(cwd, versions);
  }
  const version = versions.get(name);
  if (!version)
    throw new Error(`No "${name}" workspace project, for "${range}"`);

  const spec = range.slice("workspace:".length);
  if (spec === "*") return version;
  if (spec === "^" || spec === "~") return spec + version;
  return spec;
}

/** Replaces the `workspace:` and `catalog:` ranges of the given manifest */
function resolveProtocols(manifest: Record<string, any>, cwd: string) {
  for (const type of DEPENDENCY_TYPES) {
    for (const [name, range] of Object.entries<string>(manifest[type] ?? {})) {
      if (range.startsWith("workspace:")) {
        manifest[type][name] = resolveWorkspaceRange(name, range, cwd);
      } else if (range.startsWith("catalog:")) {
        manifest[type][name] = resolveCatalog(name, range, cwd);
      }
    }
  }
}

// Bump when the generated proxy packages change
const PROXY_VERSION = 2;

interface ConditionResolution {
  type: "custom:condition";
  name: string;
  spec: string;
}

/** The range of a `<name>-<test>-<result>` alias of `name` to `range` */
function aliasRange(name: string, range: string, cwd: string) {
  if (range.startsWith("catalog:")) range = resolveCatalog(name, range, cwd);
  if (range.startsWith("workspace:")) {
    return `workspace:${name}@${range.slice("workspace:".length)}`;
  }
  if (range.startsWith("npm:")) return range;
  if (/^[a-z]+:/.test(range)) {
    throw new Error(`Unsupported range in a condition: "${range}"`);
  }
  return `npm:${name}@${range}`;
}

function makeProxyPackage(
  config: ConditionsConfig,
  { name, spec }: { name: string; spec: string },
  cwd: string
) {
  const { test, consequent, alternate, esmExports, peers } =
    parseCondition(spec);
  assertKnownCondition(config, test);
  const defaultValue = !!config[test].default;

  const aliases = {
    true: consequent == null ? null : aliasRange(name, consequent, cwd),
    false: alternate == null ? null : aliasRange(name, alternate, cwd),
  };

  const hash = createHash("sha256")
    .update(
      [
        PROXY_VERSION,
        test,
        aliases.true || "-",
        aliases.false || "-",
        esmExports?.join("|") || "-",
        peers?.join("|") || "-",
        defaultValue ? "1" : "0",
      ].join("\0")
    )
    .digest("hex")
    .slice(0, 8);
  const version = `0.0.0-condition-${hash}`;

  const prepare = (range: string | null, result: boolean) => {
    if (range == null) {
      return {
        dependency: null,
        require: `null`,
        esmHeader: ``,
        imported: `{ __proto__: null }`,
        types: null,
      };
    }
    const alias = `${name}-${test}-${result}`;
    const varId = `if_${result}`;
    // TypeScript imports @types/foo and @types/scope__foo as foo and @scope/foo
    const typesModule = alias.replace(/^@types\/(?:([^_/]+)__)?/, (_, scope) =>
      scope ? `@${scope}/` : ""
    );
    return {
      dependency: { [alias]: range },
      require: `require(${JSON.stringify(alias)})`,
      esmHeader: `import * as ${varId} from ${JSON.stringify(alias)};`,
      imported: varId,
      types: `import mod = require(${JSON.stringify(typesModule)});\nexport = mod;`,
    };
  };
  const ifTrue = prepare(aliases.true, true);
  const ifFalse = prepare(aliases.false, false);

  const manifest = {
    name,
    version,
    dependencies: { ...ifTrue.dependency, ...ifFalse.dependency },
    ...(esmExports && {
      exports: {
        require: "./index.js",
        types: "./index.d.ts",
        default: "./index.mjs",
      },
    }),
    ...(peers && {
      peerDependencies: Object.fromEntries(peers.map(name => [name, "*"])),
    }),
  };

  const env = `process.env[${JSON.stringify(test)}]`;
  const boolFn = `\
// env vars from the cli are always strings, so !!ENV_VAR returns true for "false"
function bool(value) {
  if (value == null) return ${defaultValue};
  return value && value !== "false" && value !== "0";
}
`;

  const files: Record<string, string> = {
    "package.json": JSON.stringify(manifest, null, 2) + "\n",
    "index.js": `\
${boolFn}
module.exports = bool(${env})
  ? ${ifTrue.require}
  : ${ifFalse.require};
`,
  };

  if (esmExports) {
    files["index.js"] += `0 && (${esmExports
      .map(n => `exports.${n} = `)
      .join("")} 0);\n`;

    const named = esmExports.filter(n => n !== "default");
    files["index.mjs"] = `\
${boolFn}
${ifTrue.esmHeader}
${ifFalse.esmHeader}

export const { ${named.join(", ")} } = bool(${env}) ? ${ifTrue.imported} : ${ifFalse.imported};
`;
    if (esmExports.includes("default")) {
      files["index.mjs"] +=
        `export default (bool(${env}) ? ${ifTrue.imported} : ${ifFalse.imported}).default;\n`;
    }
  }

  const types = name.startsWith("@types/")
    ? ifTrue.types || ifFalse.types
    : null;
  if (types) files["index.d.ts"] = types + "\n";

  return { manifest, files };
}

/**
 * The pnpmfile hooks, resolvers and fetchers that implement the conditions.
 *
 * A dependency with a `condition:` range resolves to a generated proxy
 * package, which depends on both ranges (as `<name>-<test>-true` and
 * `<name>-<test>-false` aliases) and re-exports the one that the condition
 * selects when it's loaded. The lockfile doesn't depend on the values of the
 * conditions.
 */
export function createConditionsPnpmfile(config: ConditionsConfig) {
  return {
    hooks: {
      beforePacking<T extends Record<string, any>>(pkg: T, dir: string) {
        materializeManifest(pkg, config, { fields: true });
        // pnpm already replaced the workspace: and catalog: ranges of the
        // package.json file, but not the ones that the conditions selected
        resolveProtocols(pkg, dir);
        return pkg;
      },
    },
    resolvers: [
      {
        canResolve: ({ bareSpecifier }: { bareSpecifier?: string }) =>
          hasConditionProtocol(bareSpecifier),
        resolve(
          { alias, bareSpecifier }: { alias: string; bareSpecifier: string },
          { projectDir }: { projectDir: string }
        ) {
          const { manifest } = makeProxyPackage(
            config,
            { name: alias, spec: bareSpecifier },
            projectDir
          );
          const resolution: ConditionResolution = {
            type: "custom:condition",
            name: alias,
            spec: bareSpecifier,
          };
          return {
            id: `${alias}@${manifest.version}`,
            resolution,
            manifest,
          };
        },
      },
    ],
    fetchers: [
      {
        canFetch: (_id: string, resolution: { type?: string }) =>
          resolution.type === "custom:condition",
        fetch(
          _cafs: unknown,
          resolution: ConditionResolution,
          opts: { lockfileDir?: string }
        ) {
          const lockfileDir = opts.lockfileDir ?? process.cwd();
          const { manifest, files } = makeProxyPackage(
            config,
            resolution,
            lockfileDir
          );
          const dir = path.join(
            lockfileDir,
            "node_modules",
            ".pnpm-conditions",
            `${manifest.name.replace("/", "+")}@${manifest.version}`
          );
          mkdirSync(dir, { recursive: true });
          for (const [file, content] of Object.entries(files)) {
            writeFileSync(path.join(dir, file), content);
          }
          return { delegate: { type: "directory", directory: dir } };
        },
      },
    ],
  };
}
