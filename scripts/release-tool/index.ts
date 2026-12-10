// Versions and publishes the workspace packages.
//
//   pnpm release-tool version [<version>] [-f <pkg>]... [--all] [--yes] [--dry]
//                             [--tag-version-prefix <prefix>]
//   pnpm release-tool publish [--yes] [--tag <tag>] [--tag-version-prefix <prefix>]
//                             [--provenance] [--stage]
//   pnpm release-tool check-cycles
//
// Port of https://github.com/nicolo-ribaudo/yarn-plugin-babel-release-tool.
// The `releaseTool` field of the root package.json configures it:
// - `ignoreChanges`: patterns of files whose changes don't cause a package to
//   be released.
// - `implicitDependencies`: build-time dependencies between packages. When one
//   of the listed dependencies is released, the dependent is released too.

import { execFile, execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs, promisify } from "node:util";
import { filter as minimatchFilter } from "minimatch";
import semver from "semver";
import {
  listWorkspaces,
  repoRoot,
  toCommand,
  type WorkspaceInfo,
} from "../utils/workspaces.ts";
import {
  checkCycles,
  sortTopologically,
  type DependencyGraph,
} from "./graph.ts";

function run(
  file: string,
  args: string[],
  options: { stdio?: "inherit"; cwd?: string } = {}
) {
  const cmd = toCommand(file, args);
  return (
    execFileSync(cmd.file, cmd.args, {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      shell: cmd.shell,
      ...options,
    }) ?? ""
  ).trim();
}

const execFileAsync = promisify(execFile);

async function runAsync(file: string, args: string[], cwd = repoRoot) {
  const cmd = toCommand(file, args);
  const { stdout } = await execFileAsync(cmd.file, cmd.args, {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    shell: cmd.shell,
  });
  return stdout.trim();
}

/** Calls `fn` for each item, running at most `limit` calls at a time */
async function eachLimit<T>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<void>
) {
  const queue = [...items];
  const worker = async () => {
    while (queue.length > 0) await fn(queue.shift()!);
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, queue.length) }, worker)
  );
}

const git = (...args: string[]) => run("git", args);

async function confirm(message: string) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(`${message} (y/N) `);
    return /^y(?:es)?$/i.test(answer.trim());
  } finally {
    rl.close();
  }
}

async function choose(message: string, choices: Record<string, string>) {
  const entries = Object.entries(choices);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log(message);
    entries.forEach(([label, value], i) =>
      console.log(`  ${i + 1}) ${label} (${value})`)
    );
    for (;;) {
      const answer = Number(await rl.question("Choice: "));
      if (Number.isInteger(answer) && answer >= 1 && answer <= entries.length) {
        return entries[answer - 1][1];
      }
    }
  } finally {
    rl.close();
  }
}

function readManifest(ws: { dir: string }) {
  return JSON.parse(readFileSync(path.join(ws.dir, "package.json"), "utf8"));
}

function writeManifest(ws: { dir: string }, manifest: object) {
  writeFileSync(
    path.join(ws.dir, "package.json"),
    JSON.stringify(manifest, null, 2) + "\n"
  );
}

function getReleaseToolConfig(): {
  ignoreChanges: string[];
  implicitDependencies: Record<string, string[]>;
} {
  const { releaseTool = {} } = readManifest({ dir: repoRoot });
  return {
    ignoreChanges: releaseTool.ignoreChanges ?? [],
    implicitDependencies: releaseTool.implicitDependencies ?? {},
  };
}

// https://github.com/lerna/lerna/blob/master/utils/describe-ref/lib/describe-ref.js
function getLastTag(prerelease: boolean) {
  const name = git(
    "describe",
    "--abbrev=0",
    "--first-parent",
    prerelease ? "--match" : "--exclude",
    "*-*"
  );
  // semver accepts the "v" prefix
  const version = name.slice(name.lastIndexOf("@") + 1);
  return { name, version };
}

function pkgList(workspaces: WorkspaceInfo[]) {
  return workspaces.map(ws => ` - ${ws.name}: ${ws.version}`).join("\n");
}

async function version(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      "force-update": { type: "string", short: "f", multiple: true },
      yes: { type: "boolean" },
      "tag-version-prefix": { type: "string" },
      all: { type: "boolean" },
      dry: { type: "boolean" },
    },
  });
  if (positionals.length > 1) throw new Error("Too many arguments");
  const requested = positionals[0];

  const lastTag = getLastTag(false);
  const lastPrereleaseTag = getLastTag(true);
  const ignoreLastPrerelease = semver.gt(
    lastTag.version,
    lastPrereleaseTag.version
  );

  let previousTag: { name: string; version: string };
  let nextVersion: string;
  if (requested === "patch" || requested === "minor" || requested === "major") {
    nextVersion = semver.inc(lastTag.version, requested)!;
    previousTag = lastTag;
  } else if (requested === "prerelease") {
    if (ignoreLastPrerelease) {
      throw new Error(
        "You must explicitly define which prerelease version you want."
      );
    }
    nextVersion = semver.inc(lastPrereleaseTag.version, requested)!;
    previousTag = lastPrereleaseTag;
  } else if (requested != null) {
    nextVersion = requested;
    previousTag =
      nextVersion.includes("-") && !ignoreLastPrerelease
        ? lastPrereleaseTag
        : lastTag;
  } else {
    let currentDesc = lastTag.version;
    let choices: Record<string, string> = {
      Patch: semver.inc(lastTag.version, "patch")!,
      Minor: semver.inc(lastTag.version, "minor")!,
      Major: semver.inc(lastTag.version, "major")!,
    };
    let pre;
    if (!ignoreLastPrerelease) {
      currentDesc += ` and ${lastPrereleaseTag.version}`;
      pre = semver.inc(lastPrereleaseTag.version, "prerelease")!;
      choices = { ...choices, Prerelease: pre };
    }
    nextVersion = await choose(
      `Select a new version (currently ${currentDesc}):`,
      choices
    );
    previousTag = nextVersion === pre ? lastPrereleaseTag : lastTag;
  }

  const { ignoreChanges, implicitDependencies } = getReleaseToolConfig();
  const workspaces = listWorkspaces().filter(ws => ws.cwd !== ".");
  const changed = getChangedWorkspaces(
    workspaces,
    previousTag.name,
    ignoreChanges,
    implicitDependencies,
    new Set(values["force-update"]),
    !!values.all
  );

  const changes = changed
    .map(ws => ` - ${ws.name}: ${ws.version} => ${nextVersion}`)
    .join("\n");
  console.log(`\nChanges:\n${changes}\n`);
  if (values.dry) return;
  if (
    !values.yes &&
    !(await confirm("Are you sure you want to create these versions?"))
  ) {
    return;
  }

  const root = readManifest({ dir: repoRoot });
  root.version = nextVersion;
  writeManifest({ dir: repoRoot }, root);
  updateManifests(changed, workspaces, nextVersion);

  const tag = (values["tag-version-prefix"] ?? "v") + nextVersion;
  if (
    !values.yes &&
    !(await confirm(
      `Are you sure you want to commit and tag these changes as "${tag}"?`
    ))
  ) {
    return;
  }
  git("add", ".");
  git("commit", "-m", tag);
  git("tag", tag, "-m", tag);
}

function getChangedWorkspaces(
  workspaces: WorkspaceInfo[],
  since: string,
  ignorePatterns: string[],
  implicitDependencies: Record<string, string[]>,
  forced: Set<string>,
  all: boolean
) {
  const ignoreFilters = ignorePatterns.map(p =>
    minimatchFilter(`!${p}`, { matchBase: true, dot: true })
  );
  const byName = new Map(workspaces.map(ws => [ws.name, ws]));
  const changed = new Set<WorkspaceInfo>();

  for (const ws of workspaces) {
    if (all || forced.has(ws.name!)) {
      changed.add(ws);
      continue;
    }
    const diff = git("diff", "--name-only", since, "--", ws.dir);
    const files = ignoreFilters.reduce(
      (files, filter) => files.filter(filter),
      diff === "" ? [] : diff.split("\n")
    );
    if (files.length > 0) changed.add(ws);
  }

  // Release the implicit dependents of the released packages, until there are
  // no more changes (this also works with cycles).
  let updated;
  do {
    updated = false;
    for (const [dependent, dependencies] of Object.entries(
      implicitDependencies
    )) {
      const dependentWs = byName.get(dependent)!;
      if (changed.has(dependentWs)) continue;
      if (dependencies.some(dep => changed.has(byName.get(dep)!))) {
        changed.add(dependentWs);
        updated = true;
      }
    }
  } while (updated);

  return Array.from(changed).sort((a, b) =>
    a.dir < b.dir ? -1 : a.dir > b.dir ? 1 : 0
  );
}

function updateManifests(
  changed: WorkspaceInfo[],
  workspaces: WorkspaceInfo[],
  nextVersion: string
) {
  // First, update the version of the packages to be released
  for (const ws of changed) ws.version = nextVersion;

  // Then bump the versions in their `workspace:^x.y.z` dependencies (the bare
  // `workspace:^` ones don't need to change)
  const versions = new Map(workspaces.map(ws => [ws.name, ws.version]));
  for (const ws of changed) {
    const manifest = readManifest(ws);
    manifest.version = nextVersion;
    for (const [name, range] of Object.entries<string>(
      manifest.dependencies ?? {}
    )) {
      const depVersion = versions.get(name);
      if (depVersion == null) continue;
      manifest.dependencies[name] = range.replace(
        /workspace:(?=\^?\d)[\w^.-]+/g,
        `workspace:^${depVersion}`
      );
    }
    writeManifest(ws, manifest);
  }
}

function getPublicWorkspaces() {
  return listWorkspaces().filter(ws => ws.cwd !== "." && !ws.private);
}

function getDependencies(workspaces: WorkspaceInfo[]) {
  const names = new Set(workspaces.map(ws => ws.name));
  return new Map(
    workspaces.map(ws => {
      const { dependencies = {}, optionalDependencies = {} } = readManifest(ws);
      const deps = Object.keys({ ...dependencies, ...optionalDependencies });
      return [ws.name!, deps.filter(dep => names.has(dep))];
    })
  );
}

async function publish(argv: string[]) {
  const { values } = parseArgs({
    args: argv,
    options: {
      yes: { type: "boolean" },
      tag: { type: "string", default: "latest" },
      "tag-version-prefix": { type: "string", default: "v" },
      provenance: { type: "boolean" },
      stage: { type: "boolean" },
    },
  });

  const tags = git(
    "tag",
    "--sort",
    "version:refname",
    "--points-at",
    "HEAD",
    "--list",
    `${values["tag-version-prefix"]}*.*.*`
  );
  if (!tags) throw new Error("No version tag found");

  // The packages whose package.json changed in the version commit
  const changedDirs = new Set(
    git(
      "diff-tree",
      "--name-only",
      "--no-commit-id",
      "--root",
      "-r",
      "-c",
      "HEAD"
    )
      .split("\n")
      .filter(file => path.posix.basename(file) === "package.json")
      .map(file => path.posix.dirname(file))
  );
  const workspaces = getPublicWorkspaces().filter(ws =>
    changedDirs.has(ws.cwd)
  );

  const dependencies = getDependencies(workspaces);
  const cycles = checkCycles(dependencies);
  if (cycles.length > 0) {
    for (const cycle of cycles) console.error(cycle);
    process.exitCode = 1;
    return;
  }

  if (workspaces.length === 0) {
    console.log("No packages to publish");
    return;
  }

  const sorted = sortTopologically(dependencies);
  const byName = new Map(workspaces.map(ws => [ws.name!, ws]));
  console.log(
    `\nUpdated packages:\n${pkgList(sorted.map(n => byName.get(n)!))}\n`
  );
  if (
    !values.yes &&
    !(await confirm(
      `Are you sure you want to ${values.stage ? "stage" : "create"} these versions?`
    ))
  ) {
    return;
  }

  console.log(
    `${values.stage ? "Staging" : "Publishing"} ${sorted.length} packages`
  );
  if (values.stage) {
    await stagePackages(byName, dependencies, values);
    return;
  }

  // pnpm publishes the selected workspace packages in topological order, and
  // replaces the workspace: and catalog: ranges in their manifests.
  const args = [
    "publish",
    "--recursive",
    ...sorted.flatMap(name => ["--filter", name]),
    "--tag",
    values.tag,
    "--no-git-checks",
  ];
  if (values.provenance) args.push("--provenance");
  run("pnpm", args, { stdio: "inherit" });
}

/**
 * Packs each package with pnpm (which replaces the workspace: and catalog:
 * ranges), and stages it with `npm stage publish`, so that it can be approved
 * later with `npm stage approve`. The registry and the authentication come
 * from the npm config.
 *
 * Like the Yarn plugin, it packs everything first, then stages the packages
 * after their dependencies, four at a time. A failure doesn't stop the
 * other packages, but makes the command fail.
 */
async function stagePackages(
  byName: Map<string, WorkspaceInfo>,
  dependencies: DependencyGraph,
  { tag, provenance }: { tag?: string; provenance?: boolean }
) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "release-tool-stage-"));
  try {
    const tarballs = new Map<string, string>();
    await eachLimit([...byName.values()], 4, async ws => {
      const stdout = await runAsync(
        "pnpm",
        ["pack", "--json", "--pack-destination", dir],
        ws.dir
      );
      // The output of the prepack and postpack scripts comes before the JSON
      const { filename } = JSON.parse(stdout.slice(stdout.search(/^\{/m)));
      tarballs.set(ws.name!, filename);
    });

    const remaining = new Set(byName.keys());
    while (remaining.size > 0) {
      const ready = [...remaining].filter(
        name => !dependencies.get(name)!.some(dep => remaining.has(dep))
      );
      await eachLimit(ready, 4, async name => {
        const ws = byName.get(name)!;
        const args = ["stage", "publish", tarballs.get(name)!, "--tag", tag!];
        if (provenance) args.push("--provenance");
        try {
          const stdout = await runAsync("npm", args);
          const stageId = /\(staged with id (.+)\)/.exec(stdout)?.[1];
          console.log(
            `Staged ${name} ${ws.version}` +
              (stageId ? ` (stage id: ${stageId})` : "")
          );
        } catch (error) {
          console.error(`Error while staging ${name}:\n${error}`);
          process.exitCode = 1;
        }
      });
      for (const name of ready) remaining.delete(name);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function checkCyclesCommand() {
  const cycles = checkCycles(getDependencies(getPublicWorkspaces()));
  for (const cycle of cycles) console.error(cycle);
  if (cycles.length > 0) process.exitCode = 1;
}

const commands: Record<string, (argv: string[]) => unknown> = {
  version,
  publish,
  "check-cycles": checkCyclesCommand,
};

const [command, ...argv] = process.argv.slice(2);
if (!Object.hasOwn(commands, command)) {
  console.error(
    `Usage: pnpm release-tool <${Object.keys(commands).join("|")}> [options]`
  );
  process.exitCode = 1;
} else {
  await commands[command](argv);
}
