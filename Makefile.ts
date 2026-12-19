/* eslint-disable @typescript-eslint/dot-notation */

// This script only depends on Node.js builtins: `make bootstrap` runs it
// before (and while) node_modules is reinstalled.

import path from "node:path";
import mod from "node:module";
import {
  readFileSync,
  writeFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
  rmSync,
  globSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { satisfiesRequiredVersionRange } from "./scripts/utils/required-version.ts";

mod.enableCompileCache?.();

type Target = (args?: string[]) => void;

const targets: Record<string, Target> = Object.create(null);
const doneTargets = new Set<string>();

function runTarget(name: string, args?: string[]) {
  if (doneTargets.has(name)) return;
  doneTargets.add(name);
  targets[name](args);
}

// `target["name"] = fn` defines a target, and `target["name"]()` runs it,
// unless it already ran.
const target: Record<string, Target> = new Proxy(targets, {
  get(_, name: string) {
    console.log(`make ${name}`);
    return () => runTarget(name);
  },
});

const SOURCES = ["packages", "codemods", "eslint"];

// Run the Yarn release checked into the repository directly, as the global
// `yarn` command would do: it avoids its startup cost and, on Windows,
// spawning a .cmd shim.
const YARN_PATH = path.resolve(
  import.meta.dirname,
  /^yarnPath: *(\S+)/m.exec(
    readFileSync(path.join(import.meta.dirname, ".yarnrc.yml"), "utf8")
  )![1]
);

const COMMANDS: Record<string, string[]> = {
  node: [process.execPath],
  yarn: [process.execPath, YARN_PATH],
};

function exec(
  executable: string,
  args: string[],
  cwd?: string,
  inheritStdio = true,
  noExit = false
): string {
  console.log(`${executable} ${args.join(" ")}`);

  const [file, ...fileArgs] = COMMANDS[executable] ?? [executable];
  const result = spawnSync(file, [...fileArgs, ...args], {
    stdio: inheritStdio ? "inherit" : ["inherit", "pipe", "pipe"],
    cwd: cwd && path.resolve(cwd),
    // `env()` replaces `process.env`, which Node.js >= 26.11 no longer passes
    // to child processes by default.
    env: process.env,
    encoding: "utf8",
    maxBuffer: 100 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const exitCode = result.status ?? 1;
    const error = Object.assign(
      new Error(
        `\ncommand: ${executable} ${args.join(" ")}\ncode: ${exitCode}` +
          (inheritStdio ? "" : `\n${result.stderr}`)
      ),
      { exitCode }
    );
    if (inheritStdio) {
      console.error(error);
      if (!noExit) {
        // eslint-disable-next-line n/no-process-exit
        process.exit(exitCode);
      }
    }
    throw error;
  }
  return inheritStdio ? "" : result.stdout.replace(/\r?\n$/, "");
}

function yarn(
  args: string[],
  cwd?: string,
  inheritStdio?: boolean,
  noExit?: boolean
) {
  return exec("yarn", args, cwd, inheritStdio, noExit);
}

function node(args: string[], cwd?: string, inheritStdio?: boolean) {
  return exec("node", args, cwd, inheritStdio);
}

function gulp(args: string[]) {
  return node(["Gulpfile.ts", ...args]);
}

// Like `rm -rf`, with glob patterns expanded.
function rm(patterns: string | string[]) {
  patterns = [patterns].flat();
  console.error(`rm -rf ${patterns.join(" ")}`);
  for (const pattern of patterns) {
    for (const file of globSync(pattern)) {
      // On Windows, removing a directory fails while another process (e.g.
      // an antivirus) still has one of its files open: retry for a while.
      rmSync(file, { recursive: true, force: true, maxRetries: 10 });
    }
  }
}

// `make gulp <task>...` runs the build tasks defined in Gulpfile.ts. It is
// handled before the targets, since the task names can also be names of
// targets.
if (process.argv[2] === "gulp") {
  gulp(process.argv.slice(3));
  // eslint-disable-next-line n/no-process-exit
  process.exit(0);
}

function env(fun: () => void, env: NodeJS.ProcessEnv) {
  const envBak = process.env;
  process.env = { ...envBak, ...env };
  fun();
  process.env = envBak;
}

/**
 * CLEAN
 */

target["clean-all"] = function () {
  rm(["package-lock.json", ".changelog"]);

  SOURCES.forEach(source => {
    rm(`${source}/*/test/tmp`);
    rm(`${source}/*/package-lock.json`);
  });

  target["clean"]();
  target["clean-lib"]();
  target["clean-node-modules"]();
  target["clean-ts"]();
};

target["clean-node-modules"] = function () {
  rm("node_modules");
  SOURCES.forEach(source => {
    rm(`${source}/*/node_modules`);
  });
};

target["clean"] = function () {
  target["test-clean"]();

  rm([".npmrc", "coverage", "packages/*/npm-debug*"]);
  // Keep the build cache: its entries are never stale, and it is removed
  // together with node_modules by clean-all.
  const cacheDir = "node_modules/.cache";
  if (existsSync(cacheDir)) {
    for (const name of readdirSync(cacheDir)) {
      if (name !== "babel-build") rm(`${cacheDir}/${name}`);
    }
  }
};

target["test-clean"] = function () {
  SOURCES.forEach(source => {
    rm(`${source}/*/test/tmp`);
    rm(`${source}/*/test-fixtures.json`);
  });
};

target["clean-lib"] = function () {
  rm(SOURCES.map(source => `${source}/*/lib`));
};

target["clean-runtime-helpers"] = function () {
  rm([
    "packages/babel-runtime/helpers/**/*.js",
    "packages/babel-runtime-corejs2/helpers/**/*.js",
    "packages/babel-runtime-corejs3/helpers/**/*.js",
    "packages/babel-runtime/helpers/**/*.mjs",
    "packages/babel-runtime-corejs2/helpers/**/*.mjs",
    "packages/babel-runtime-corejs3/helpers/**/*.mjs",
    "packages/babel-runtime-corejs2/core-js",
    "packages/babel-runtime-corejs3/core-js",
    "packages/babel-runtime-corejs3/core-js-stable",
  ]);
};

target["bootstrap-only"] = function () {
  target["clean-all"]();

  yarn(["install"]);
};

target["bootstrap"] = function () {
  target["bootstrap-only"]();

  target["generate-tsconfig"]();
  target["build"]();
};

target["build"] = function () {
  if (process.env.BABEL_COVERAGE === "true") {
    target["build-no-bundle"]();
    return;
  }

  target["clean"]();
  target["clean-lib"]();

  env(
    () => {
      gulp(["build-dev-standalone"]);
    },
    { BABEL_ENV: "development" }
  );
};

target["build-standalone"] = function () {
  gulp(["build-babel-standalone"]);
};

target["build-bundle"] = function () {
  target["clean"]();
  target["clean-lib"]();
  target["bundle-babel-parser-dts"]();

  gulp(["build"]);

  target["build-dist"]();
};

target["build-no-bundle"] = function () {
  target["clean"]();
  target["clean-lib"]();

  env(
    () => {
      gulp(["build-dev"]);
    },
    { BABEL_ENV: "development" }
  );
};

target["build-flow-typings"] = function () {
  writeFileSync(
    "packages/babel-types/lib/index.js.flow",
    node(["packages/babel-types/scripts/generators/flow.ts"], undefined, false)
  );
};

target["build-dist"] = function () {
  target["build-plugin-transform-runtime-dist"]();
};

target["build-plugin-transform-runtime-dist"] = function () {
  node(["scripts/build-dist.ts"], "packages/babel-plugin-transform-runtime");
};

// Used by the release workflow: it must lint and test what is being published.
target["prepublish"] = function () {
  prepublish(() => target["test"]());
};

// The following variants are only meant for CI jobs that need the publish
// build: linting and type checking the same sources is already done by the
// "Lint" CI jobs, so they only emit the declaration files.
target["prepublish-no-lint"] = function () {
  env(() => prepublish(() => target["test-only"]()), {
    TSCHECK_EMIT_ONLY: "true",
  });
};

target["prepublish-no-test"] = function () {
  env(() => prepublish(() => {}), { TSCHECK_EMIT_ONLY: "true" });
};

function prepublish(check: () => void) {
  target["bootstrap-only"]();

  env(
    () => {
      target["prepublish-build"]();
      check();
    },
    {
      IS_PUBLISH: "true",
    }
  );
}

target["prepublish-build"] = function () {
  target["clean"]();
  target["clean-lib"]();
  target["clean-runtime-helpers"]();
  target["clean-ts"]();

  node(["scripts/generators/npm-ignore.ts"]);

  env(
    () => {
      // The bundles, @babel/standalone, the runtime helpers and the type
      // declarations are built by a single task, which runs them in parallel.
      gulp(["build-publish"]);
      if (!process.env.TSCHECK_EMIT_ONLY) {
        target["tscheck-helpers"]();
        yarn(["tsc", "-p", "tsconfig.dts-bundles.json"]);
      }
      target["clone-license"]();
      target["build-flow-typings"]();
    },
    {
      NODE_ENV: "production",
      BABEL_ENV: "production",
      STRIP_BABEL_VERSION_FLAG: "true",
      IS_PUBLISH: "true",
    }
  );
};

target["prepublish-build-standalone"] = function () {
  env(
    () => {
      target["build-standalone"]();
    },
    {
      BABEL_ENV: "production",
      IS_PUBLISH: "true",
    }
  );
};

target["prepublish-prepare-dts"] = function () {
  target["clean-ts"]();
  target["tscheck"]();
  target["prepublish-prepare-dts-no-clean"]();
};

target["bundle-babel-parser-dts"] = function () {
  target["tscheck-babel-parser"]();
  gulp(["bundle-babel-parser-dts"]);
};

target["prepublish-prepare-dts-no-clean"] = function () {
  gulp(["bundle-dts"]);
  if (!process.env.TSCHECK_EMIT_ONLY) {
    yarn(["tsc", "-p", "tsconfig.dts-bundles.json"]);
  }
};

target["watch-perf"] = function () {
  env(
    () => {
      gulp(["watch-perf"]);
    },
    {
      NODE_ENV: "production",
      BABEL_ENV: "production",
      STRIP_BABEL_8_FLAG: "true",
      IS_PUBLISH: "true",
    }
  );
};

target["tscheck"] = function () {
  target["generate-tsconfig"]();
  node(["scripts/parallel-tsc/tsc.ts", "."]);
  if (!process.env.TSCHECK_EMIT_ONLY) {
    target["tscheck-helpers"]();
  }
};

target["tscheck-babel-parser"] = function () {
  node(["scripts/parallel-tsc/tsc.ts", "./packages/babel-parser"]);
};

target["tscheck-helpers"] = function () {
  yarn(["tsc", "-p", "./packages/babel-helpers/src/helpers/tsconfig.json"]);
};

target["clean-ts"] = function () {
  // ts doesn't generate declaration files after we remove the output directory manually when incremental==true
  rm("tsconfig.tsbuildinfo");
  rm("*/*/tsconfig.tsbuildinfo");
  rm("dts");
};

target["generate-tsconfig"] = function () {
  node(["scripts/generators/tsconfig.ts"]);
  node(["scripts/generators/archived-libs-typings.ts"]);
};

target["generate-type-helpers"] = function () {
  gulp(["generate-type-helpers"]);
};

target["clone-license"] = function () {
  node(["scripts/clone-license.ts"]);
};

/**
 * DEV
 */

const ESLINT_ARGS = [
  "--format",
  "codeframe",
  "--flag",
  "unstable_native_nodejs_ts_config",
];
const ESLINT_NON_PACKAGES_SOURCES = [
  "eslint",
  "codemods",
  "scripts",
  "benchmark",
  "*.{js,cjs,mjs,ts}",
];

function eslintCheck() {
  // Use a single TS program (tsconfig.lint.json) for the whole repository, so
  // that we don't need to split the work to stay under the heap size limit.
  // Each worker has its own program: use a fixed number of workers, because
  // the memory usage grows with it.
  env(
    () =>
      yarn([
        "eslint",
        "packages",
        ...ESLINT_NON_PACKAGES_SOURCES,
        ...ESLINT_ARGS,
        "--concurrency",
        "2",
      ]),
    {
      BABEL_ENV: "test",
      BABEL_ESLINT_FLAT_TSCONFIG: "true",
      // tsconfig.lint.json reports false positives when it's not a single run
      TSESTREE_SINGLE_RUN: "true",
      NODE_OPTIONS: "--max-old-space-size=6144",
    }
  );
}

function eslintFix() {
  const eslintArgs = [...ESLINT_ARGS, "--concurrency", "auto", "--fix"];

  const packagesPackages = readdirSync("packages").filter(n =>
    existsSync(`packages/${n}/package.json`)
  );
  const chunks = [];
  // The project service keeps one TS program per package, and linting everything
  // at the same time needs too much memory and crashes.
  // Do it in batches packages
  for (let i = 0, chunkSize = 12; i < packagesPackages.length; i += chunkSize) {
    if (packagesPackages.length - i === 1) {
      // Only one package remaining
      chunks.push([`packages/${packagesPackages[i]}/**/*`]);
    } else {
      chunks.push([
        `packages/{${packagesPackages.slice(i, i + chunkSize)}}/**/*`,
      ]);
    }
  }
  chunks.push(ESLINT_NON_PACKAGES_SOURCES);

  if (process.env.ESLINT_GO_BRRRR) {
    // Run in a single process with workers. Needs a lot of memory (23GiB).
    env(
      () =>
        yarn([
          "eslint",
          "packages",
          ...ESLINT_NON_PACKAGES_SOURCES,
          ...eslintArgs,
        ]),
      {
        BABEL_ENV: "test",
        NODE_OPTIONS: "--max-old-space-size=8192",
      }
    );
  } else {
    let err = null;
    for (const chunk of chunks) {
      try {
        env(
          () =>
            yarn(
              ["eslint", ...chunk, ...eslintArgs],
              undefined,
              undefined,
              true
            ),
          { BABEL_ENV: "test" }
        );
      } catch (e: any) {
        err = e;
      }
    }
    // eslint-disable-next-line n/no-process-exit
    if (err) process.exit(err.exitCode);
  }
}

target["lint"] = function () {
  env(() => target["tscheck"](), { TSCHECK_SILENT: "true" });
  eslintCheck();
  yarn(["tstyche"]);
  target["lint-prettier"]();
};

target["lint-ci"] = function () {
  target["tscheck"]();
  eslintCheck();
  yarn(["tstyche"]);
  target["lint-prettier"]();
  target["prepublish-prepare-dts-no-clean"]();
};

target["lint-prettier"] = function () {
  yarn(["prettier", ".", "--check"]);
};

target["fix"] = function () {
  target["fix-js"]();
  target["fix-prettier"]();
};

target["fix-js"] = function () {
  env(() => target["tscheck"](), { TSCHECK_SILENT: "true" });
  eslintFix();
};

target["fix-prettier"] = function () {
  yarn(["prettier", ".", "--write"]);
};

target["watch"] = function () {
  target["build-no-bundle"]();

  env(
    () => {
      gulp(["watch"]);
    },
    {
      BABEL_ENV: "development",
      WATCH_SKIP_BUILD: "true",
    }
  );
};

target["test"] = function () {
  target["lint"]();
  target["test-only"]();
};

target["test-only"] = function (args = []) {
  yarn(["jest", ...args]);
};

target["test-cov"] = function () {
  target["build"]();

  env(
    () => {
      yarn(["c8", "jest"]);
    },
    {
      BABEL_ENV: "test",
      BABEL_COVERAGE: "true",
    }
  );
};

function bootstrapParserTests(
  name: string,
  repoURL: string,
  subPaths: string[]
) {
  function getParserTestsCommit(id: string): string {
    const content = readFileSync("./Makefile", "utf8");
    const commit = new RegExp(`${id}_COMMIT = (\\w{40})`).exec(content)![1];
    if (!commit) throw new Error(`Could not find ${id}_COMMIT in Makefile`);
    return commit;
  }

  const dir = "./build/" + name.toLowerCase();

  rm(dir);
  console.log("mkdir -p build");
  mkdirSync("build", { recursive: true });

  exec("git", [
    "clone",
    "--filter=blob:none",
    "--sparse",
    "--depth",
    "1",
    "--revision=" + getParserTestsCommit(name),
    repoURL,
    dir,
  ]);

  exec("git", ["sparse-checkout", "set", ...subPaths], dir);
}

target["bootstrap-test262"] = function () {
  bootstrapParserTests("TEST262", "https://github.com/tc39/test262.git", [
    "test",
    "harness",
  ]);
};

target["bootstrap-typescript"] = function () {
  bootstrapParserTests(
    "TYPESCRIPT",
    "https://github.com/microsoft/TypeScript.git",
    [
      "tsc/testdata/tests/cases/compiler",
      "tsc/testdata/baselines/reference/compiler",
    ]
  );
};

target["bootstrap-flow"] = function () {
  bootstrapParserTests("FLOW", "https://github.com/facebook/flow.git", [
    "src/parser/test/flow",
  ]);
};

/**
 * PUBLISH
 */

target["new-version-checklist"] = function () {
  // eslint-disable-next-line no-constant-condition
  if (0) {
    console.log(
      `
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
!!!!!!                                                   !!!!!!
!!!!!! Write any important message here, and change the  !!!!!!
!!!!!! if (0) above to if (1)                            !!!!!!
!!!!!!                                                   !!!!!!
!!!!!!                                                   !!!!!!
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
    `.trim()
    );
    // eslint-disable-next-line n/no-process-exit
    process.exit(1);
  }
};

// Exits when a REQUIRED_VERSION range rejects the bumped @babel/core version.
// Skips pre-releases, whose packages also accept their own version.
function checkRequiredVersions(hint = "") {
  const coreVersion = JSON.parse(
    readFileSync("packages/babel-core/package.json", "utf8")
  ).version;
  if (coreVersion.includes("-")) return;

  let found = 0;
  const unsatisfied = [];
  for (const file of globSync(
    "{packages,eslint}/*/src/**/*.{ts,js,cjs,mjs,cts,mts}"
  )) {
    const source = readFileSync(file, "utf8");
    for (const [call, range] of source.matchAll(
      /REQUIRED_VERSION\("([^"]+)"\)/g
    )) {
      found++;
      if (!satisfiesRequiredVersionRange(coreVersion, range)) {
        unsatisfied.push(`  ${file}: ${call}`);
      }
    }
  }
  if (found === 0) {
    // The glob or the regex is out of date
    console.error('No REQUIRED_VERSION("...") call found to check.');
    // eslint-disable-next-line n/no-process-exit
    process.exit(1);
  }
  if (unsatisfied.length > 0) {
    console.error(
      `These ranges do not accept @babel/core ${coreVersion}, its latest version on npm after this release:\n` +
        unsatisfied.join("\n") +
        hint
    );
    // eslint-disable-next-line n/no-process-exit
    process.exit(1);
  }
}

target["check-required-versions"] = function () {
  checkRequiredVersions();
};

target["new-version"] = function () {
  target["new-version-checklist"]();

  exec("git", ["pull", "--rebase"]);
  const head = exec("git", ["rev-parse", "HEAD"], undefined, false);
  yarn(["release-tool", "version", "-f", "@babel/standalone"]);

  // A declined prompt creates no commit
  if (exec("git", ["rev-parse", "HEAD"], undefined, false) === head) return;

  const tag = exec("git", ["describe", "--exact-match"], undefined, false);
  checkRequiredVersions(
    `\nDelete the version commit and tag before pushing them:\n  git tag -d ${tag}\n  git reset --hard HEAD^`
  );
};

// `node Makefile.ts <target>... [-- <args>]` runs the targets in order, passing
// the arguments after `--` to each of them.
{
  const argv = process.argv.slice(2);
  const dashes = argv.indexOf("--");
  const names = dashes === -1 ? argv : argv.slice(0, dashes);
  const args = dashes === -1 ? undefined : argv.slice(dashes + 1);

  if (names.length === 1 && names[0] === "--help") {
    console.log(`Available targets:\n  ${Object.keys(targets).join("\n  ")}`);
  } else {
    for (const name of names) {
      if (!(name in targets)) {
        console.error(`no such target: ${name}`);
        // eslint-disable-next-line n/no-process-exit
        process.exit(1);
      }
    }
    for (const name of names) runTarget(name, args);
  }
}
