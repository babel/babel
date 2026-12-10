// Checks (or, with --fix, applies) the rules in constraints.config.cjs to the
// package.json files of the workspace projects.
//
// Usage: pnpm constraints [--fix]
//
// The rules use the same API as Yarn constraints
// (https://yarnpkg.com/features/constraints), exposed as `Repo` instead of
// `Yarn`: see ./types.d.ts.

import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs, styleText } from "node:util";
import path from "node:path";
import { createRequire } from "node:module";
import { listWorkspaces, repoRoot } from "../utils/workspaces.ts";
import type {
  Config,
  Context,
  Dependency,
  DependencyFilter,
  DependencyType,
  Workspace,
  WorkspaceFilter,
} from "./types.d.ts";

const DEPENDENCY_TYPES: DependencyType[] = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
];

const UNSET = Symbol("unset");

/** Splits `a.b['c.d'].e` into `["a", "b", "c.d", "e"]` */
export function parsePath(fieldPath: string): string[] {
  const keys: string[] = [];
  const re = /([^.[\]]+)|\[(?:'([^']*)'|"([^"]*)")\]/y;
  let index = 0;
  while (index < fieldPath.length) {
    if (keys.length > 0 && fieldPath[index] === ".") index++;
    re.lastIndex = index;
    const match = re.exec(fieldPath);
    if (!match) throw new Error(`Invalid field path: ${fieldPath}`);
    keys.push(match[1] ?? match[2] ?? match[3]);
    index = re.lastIndex;
  }
  return keys;
}

function getIn(object: any, keys: string[]): unknown {
  for (const key of keys) {
    if (
      object == null ||
      typeof object !== "object" ||
      !Object.hasOwn(object, key)
    ) {
      return undefined;
    }
    object = object[key];
  }
  return object;
}

function setIn(object: any, keys: string[], value: unknown) {
  for (const key of keys.slice(0, -1)) {
    if (object[key] == null || typeof object[key] !== "object") {
      object[key] = {};
    }
    object = object[key];
  }
  object[keys.at(-1)!] = value;
}

function unsetIn(object: any, keys: string[]) {
  const parent = getIn(object, keys.slice(0, -1));
  if (parent != null && typeof parent === "object") {
    delete (parent as any)[keys.at(-1)!];
  }
}

function sortKeys(object: Record<string, unknown>) {
  const entries = Object.entries(object).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  );
  for (const [key] of entries) delete object[key];
  for (const [key, value] of entries) object[key] = value;
}

interface Expectation {
  keys: string[];
  /** The distinct values that the rules expect, keyed by `stringify(value)` */
  values: Map<string, unknown>;
}

interface WorkspaceState {
  workspace: Workspace;
  file: string;
  manifest: any;
  expectations: Map<string, Expectation>;
  errors: string[];
}

// Like Yarn, compare values by their JSON representation: key order matters,
// for example for the conditions in "exports".
function stringify(value: unknown) {
  return value === UNSET || value === undefined
    ? "undefined"
    : JSON.stringify(value);
}

export function createContext() {
  const states: WorkspaceState[] = [];

  function expect(state: WorkspaceState, fieldPath: string, value: unknown) {
    const keys = parsePath(fieldPath);
    const id = JSON.stringify(keys);
    let expectation = state.expectations.get(id);
    if (!expectation) {
      expectation = { keys, values: new Map() };
      state.expectations.set(id, expectation);
    }
    expectation.values.set(stringify(value), value);
  }

  for (const info of listWorkspaces()) {
    const file = path.join(info.dir, "package.json");
    const manifest = JSON.parse(readFileSync(file, "utf8"));

    const state: WorkspaceState = {
      workspace: null!,
      file,
      manifest,
      expectations: new Map(),
      errors: [],
    };
    const workspace: Workspace = {
      cwd: info.cwd,
      ident: info.name,
      manifest,
      pkg: {
        ident: info.name,
        version: info.version,
        peerDependencies: new Map(
          Object.entries(manifest.peerDependencies ?? {})
        ),
      },
      set(fieldPath, value) {
        expect(state, fieldPath, value);
      },
      unset(fieldPath) {
        expect(state, fieldPath, UNSET);
      },
      error(message) {
        state.errors.push(message);
      },
    };
    state.workspace = workspace;
    states.push(state);
  }

  const dependencies: Dependency[] = [];
  for (const state of states) {
    for (const type of DEPENDENCY_TYPES) {
      for (const [ident, range] of Object.entries<string>(
        state.manifest[type] ?? {}
      )) {
        const fieldPath = `${type}[${JSON.stringify(ident)}]`;
        dependencies.push({
          workspace: state.workspace,
          ident,
          range,
          type,
          update(range) {
            expect(state, fieldPath, range);
          },
          delete() {
            expect(state, fieldPath, UNSET);
          },
          error(message) {
            state.errors.push(`${ident} (${type}): ${message}`);
          },
        });
      }
    }
  }

  function matches<T extends object>(item: T, filter: Partial<T> = {}) {
    return Object.entries(filter).every(
      ([key, value]) => value === undefined || (item as any)[key] === value
    );
  }

  const context: Context = {
    Repo: {
      workspace(filter?: WorkspaceFilter) {
        return context.Repo.workspaces(filter)[0] ?? null;
      },
      workspaces(filter?: WorkspaceFilter) {
        return states
          .map(s => s.workspace)
          .filter(w => matches(w, filter as Partial<Workspace>));
      },
      dependency(filter?: DependencyFilter) {
        return context.Repo.dependencies(filter)[0] ?? null;
      },
      dependencies(filter?: DependencyFilter) {
        return dependencies.filter(d =>
          matches(d, filter as Partial<Dependency>)
        );
      },
    },
  };

  return { context, states };
}

/**
 * Applies the expectations of one run of the rules. Returns whether it changed
 * any package.json file, and prints the problems left if `report` is true.
 */
function applyExpectations(
  states: WorkspaceState[],
  fix: boolean,
  report: boolean
) {
  let problems = 0;
  let changedAny = false;
  for (const state of states) {
    const messages: string[] = [...state.errors];
    let changed = false;

    for (const { keys, values } of state.expectations.values()) {
      if (values.size > 1) {
        // Like Yarn, don't apply any of the conflicting values
        messages.push(
          `${keys.join(".")}: conflicting values ${[...values.keys()].join(" and ")}`
        );
        continue;
      }
      const [[expectedString, value]] = values;
      const current = getIn(state.manifest, keys);
      if (stringify(current) === expectedString) continue;

      if (fix) {
        if (value === UNSET) unsetIn(state.manifest, keys);
        else setIn(state.manifest, keys, structuredClone(value));
        if (DEPENDENCY_TYPES.includes(keys[0] as DependencyType)) {
          if (state.manifest[keys[0]]) sortKeys(state.manifest[keys[0]]);
        }
        changed = true;
      } else {
        messages.push(
          `${keys.join(".")}: expected ${expectedString}, found ${stringify(current)}`
        );
      }
    }

    problems += messages.length;
    if (changed) {
      changedAny = true;
      writeFileSync(state.file, JSON.stringify(state.manifest, null, 2) + "\n");
    }
    if (report && messages.length > 0) {
      const name = state.workspace.ident ?? state.workspace.cwd;
      console.error(styleText("bold", `${name} (${state.workspace.cwd})`));
      for (const message of messages) console.error(`  ${message}`);
    }
  }
  return { problems, changed: changedAny };
}

/**
 * Runs the constraints, and returns the number of problems left (after
 * applying the fixes, if `fix` is true).
 */
export async function runConstraints(config: Config, fix: boolean) {
  // Like Yarn, re-run the rules after fixing, since a fix can change what
  // the rules expect.
  for (let passes = fix ? 10 : 1; ; passes--) {
    const { context, states } = createContext();
    await config.constraints(context);
    const report = passes === 1;
    const { problems, changed } = applyExpectations(states, fix, report);
    if (!changed || report) {
      if (!report) applyExpectations(states, false, true);
      return problems;
    }
  }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { fix: { type: "boolean" } } });
  const require = createRequire(import.meta.url);
  const config: Config = require(path.join(repoRoot, "constraints.config.cjs"));

  const problems = await runConstraints(config, !!values.fix);
  if (problems > 0) {
    console.error(
      `\n${problems} unmet constraint${problems === 1 ? "" : "s"}` +
        (values.fix
          ? " that can't be fixed automatically."
          : ', fix with "pnpm constraints --fix".')
    );
    process.exitCode = 1;
  }
}
