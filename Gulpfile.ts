import path from "node:path";
import fs from "node:fs";
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { styleText } from "node:util";
import {
  main,
  parallel,
  runTask,
  series,
  task,
  watch as watchFiles,
} from "./scripts/utils/task-runner.ts";
import type { InputPluginOption, Plugin } from "rollup";

import rollupBabelSource from "./scripts/rollup-plugin-babel-source.ts";
import rollupStandaloneInternals from "./scripts/rollup-plugin-standalone-internals.ts";
import rollupDependencyCondition from "./scripts/rollup-plugin-dependency-condition.ts";
import babelPluginToggleBooleanFlag from "./scripts/babel-plugin-toggle-boolean-flag/plugin.ts";
import * as cache from "./scripts/build-cache.ts";
import formatCode from "./scripts/utils/formatCode.ts";
import {
  log,
  logGroup,
  pipeChildOutput,
  pipedChildEnv,
} from "./scripts/utils/logger.ts";

import type { NodePath, PluginItem, types } from "@babel/core";

const monorepoRoot = import.meta.dirname;
const require = createRequire(import.meta.url);

const defaultPackagesGlob = "./@(codemods|packages|eslint)/*";
const defaultSourcesGlob = [
  `${defaultPackagesGlob}/src/**/{*.js,*.cjs,!(*.d).ts,!(*.d).cts,!(*.d).mts}`,
  "!./packages/babel-helpers/src/helpers/*",
];
function globDefaultSources() {
  return fs
    .globSync(defaultSourcesGlob[0], {
      exclude: ["./packages/babel-helpers/src/helpers/*"],
    })
    .map(file => file.replaceAll("\\", "/"));
}

const babelStandalonePluginConfigGlob =
  "./packages/babel-standalone/scripts/pluginConfig.json";

const buildTypingsWatchGlob = [
  "./packages/babel-types/lib/definitions/**/*.js",
  "./packages/babel-types/scripts/generators/*.ts",
];

// env vars from the cli are always strings, so !!ENV_VAR returns true for "false"
function bool(value: string | undefined): boolean {
  return Boolean(value) && value !== "false" && value !== "0";
}

/**
 * map source code path to the generated artifacts path
 * @example
 * mapSrcToLib("packages/babel-core/src/index.js")
 * // returns "packages/babel-core/lib/index.js"
 * @example
 * mapSrcToLib("packages/babel-template/src/index.ts")
 * // returns "packages/babel-template/lib/index.js"
 * @example
 * mapSrcToLib("packages/babel-template/src/index.d.ts")
 * // returns "packages/babel-template/lib/index.d.ts"
 */
function mapSrcToLib(srcPath: string): string {
  const parts = srcPath
    .replace(/(?<!\.d)\.ts$/, ".js")
    .replace(/(?<!\.d)\.cts$/, ".cjs")
    .replace(/(?<!\.d)\.mts$/, ".mjs")
    .split("/");
  parts[2] = "lib";
  return parts.join("/");
}

function mapToDts(packageName: string): string {
  return packageName.replace(
    /(?<=\\|\/|^)(packages|eslint|codemods)(?=\\|\/)/,
    "dts/$1"
  );
}

function getIndexFromPackage(name: string): string {
  try {
    fs.statSync(`./${name}/src/index.ts`);
    return `${name}/src/index.ts`;
  } catch {
    return `${name}/src/index.js`;
  }
}

/**
 * The packages, as paths relative to the monorepo root
 * @example ["packages/babel-core", ...]
 */
const allPackages = Array.from(packagesIterator(new Set()));

/**
 * BUILD CACHE
 *
 * The build outputs are stored in a content-addressed cache (see
 * scripts/build-cache.ts). The key of an output is the digest of everything
 * it is built from: the "toolchain" (the build tools, their configuration and
 * the environment) and the sources it reads.
 */

// The environment variables that affect the build outputs
const buildEnvVariables = [
  "BABEL_ENV",
  "NODE_ENV",
  "IS_PUBLISH",
  "BABEL_9_BREAKING",
  "STRIP_BABEL_VERSION_FLAG",
  "CIRCLE_PR_NUMBER",
  "CIRCLE_PULL_REQUEST",
];

function digestFiles(files: string[]) {
  return cache.digest(
    ...files.toSorted().flatMap(file => [file, cache.digestFile(file)])
  );
}

let toolchainDigest: string | undefined;
function getToolchainDigest() {
  return (toolchainDigest ??= cache.digest(
    process.version,
    process.platform,
    process.arch,
    ...buildEnvVariables.map(name => `${name}=${process.env[name] ?? ""}`),
    digestFiles([
      // The versions of all the dependencies, and those that are installed
      // (by the node-modules, the pnpm and the pnp linkers)
      "yarn.lock",
      "node_modules/.yarn-state.yml",
      "node_modules/.package-map.json",
      ".pnp.cjs",
      ".yarnrc.yml",
      "package.json",
      "babel.config.ts",
      "babel-worker.ts",
      "Gulpfile.ts",
      ".prettierrc",
      ".editorconfig",
      "tsconfig.base.json",
      "tsconfig.paths.json",
      ...cache
        .expandFiles(["lib", "scripts"])
        .filter(file => !file.startsWith("scripts/parser-tests/")),
      ...allPackages.map(pkg => `${pkg}/package.json`),
      ...cache.expandFiles(allPackages.map(pkg => `${pkg}/scripts`)),
    ])
  ));
}

// Whether the build is watching the sources: see the "watch" task
let watching = false;
// The digest of the sources that the packages have been compiled from, when
// it's known: see `buildBabel`
let libSources: string | undefined;

// package -> source file -> digest
const packageSources = new Map<string, Map<string, string>>();
function getPackageSources(pkg: string) {
  let sources = packageSources.get(pkg);
  if (!sources) {
    sources = new Map();
    for (const file of cache.expandFiles([`${pkg}/src`]).sort()) {
      sources.set(file, cache.digestFile(file));
    }
    packageSources.set(pkg, sources);
  }
  return sources;
}

/**
 * Forget the digests of the sources, so that they are read again.
 * @param packages The packages whose sources may have changed. When it's not
 * specified, anything may have changed.
 */
function invalidateSources(packages?: string[]) {
  if (packages) {
    for (const pkg of packages) packageSources.delete(pkg);
  } else {
    packageSources.clear();
    toolchainDigest = undefined;
  }
}

function digestSources(packages: string[] = allPackages) {
  return cache.digest(
    ...packages.flatMap(pkg => Array.from(getPackageSources(pkg)).flat())
  );
}

// The files outside of the packages' src folders that are bundled in
// @babel/standalone, or generated by the build
const extraInputFolders = [
  "packages/babel-compat-data/data",
  "packages/babel-helper-globals/data",
  "packages/babel-preset-env/data",
  "packages/babel-runtime/regenerator",
];
const compatDataEntry = /^packages\/babel-compat-data\/[^/]+\.js$/;
function digestExtraInputs() {
  return digestFiles([
    ...cache.expandFiles(extraInputFolders),
    ...fs
      .readdirSync("packages/babel-compat-data")
      .map(name => `packages/babel-compat-data/${name}`)
      .filter(file => compatDataEntry.test(file)),
  ]);
}

/**
 * The digest of every source that can be modified by the build itself.
 */
function digestAllSources() {
  return cache.digest(digestSources(), digestExtraInputs());
}

/**
 * The digest of the source files that are read by the plugins in
 * babel.config.ts when they compile the given file: see
 * pluginBabelParserTokenType and pluginGeneratorOptimization.
 */
function digestConfigInputs(file: string) {
  const parts = [];
  if (file.startsWith("packages/babel-parser/")) {
    const tokenTypes = "packages/babel-parser/src/tokenizer/types.ts";
    parts.push(getPackageSources("packages/babel-parser").get(tokenTypes)!);
  } else if (file.startsWith("packages/babel-generator/")) {
    for (const [name, digest] of getPackageSources(
      "packages/babel-generator"
    )) {
      if (name.startsWith("packages/babel-generator/src/generators/")) {
        parts.push(name, digest);
      }
    }
  }
  return cache.digest(...parts);
}

/**
 * The cache key of the compiled version of a source file.
 */
function getLibKey(file: string) {
  const pkg = file.split("/", 2).join("/");
  return cache.digest(
    "lib",
    getToolchainDigest(),
    file,
    getPackageSources(pkg).get(file) ?? cache.digestFile(file),
    digestConfigInputs(file)
  );
}

/**
 * Run a build step, unless its outputs can be restored from the cache.
 * @param kind The name of the step
 * @param getKey The digest of everything the outputs depend on
 * @param run Builds the outputs, and returns their paths (files or folders)
 * @param options.cleanDirs The folders whose contents are fully defined by
 * the outputs
 * @param options.packages The packages whose sources are read by the step,
 * when they are not all read
 * @param options.needsLib Whether the step runs the compiled packages
 * @param options.deferred When specified, the outputs are not stored: a
 * function that stores them is added to this list
 * @returns Whether the outputs are known to be built from the sources that the
 * key was computed from
 */
async function cachedStep(
  kind: string,
  getKey: () => string,
  run: () => Promise<string[]>,
  options: {
    cleanDirs?: string[];
    packages?: string[];
    needsLib?: boolean;
    deferred?: (() => void)[];
  } = {}
) {
  if (
    // The digests of the sources are not maintained while watching
    watching ||
    // The outputs also depend on the compiled packages, which are only known
    // to match the sources right after they have been built.
    (options.needsLib && digestAllSources() !== libSources)
  ) {
    await run();
    invalidateSources(options.packages);
    return false;
  }
  const key = getKey();
  if (cache.restoreTree(kind, key, options.cleanDirs)) {
    log(`Restored '${styleText("cyan", kind)}' from the build cache`);
    return true;
  }
  const outputs = await run();
  // The step may have modified the sources. Also, if anything that it reads
  // changed while it was running, its outputs must not be cached.
  invalidateSources(options.packages);
  if (getKey() !== key) return false;
  const store = () => cache.storeTree(kind, key, cache.expandFiles(outputs));
  if (options.deferred) {
    options.deferred.push(store);
  } else {
    store();
  }
  return true;
}

const speculativeSteps = new Set<Promise<unknown>>();

/**
 * Start a build step before the sources that it reads are known to be final.
 * @param beforeRerun Called before the step runs again
 * @returns A function to call when the sources are final: it builds again if
 * they changed since the step was started.
 */
function speculate(
  getKey: () => string,
  run: () => Promise<unknown>,
  beforeRerun?: () => void
) {
  const key = getKey();
  const result = run().then(
    () => null,
    (error: unknown) => ({ error })
  );
  speculativeSteps.add(result);
  return function settle() {
    const settled = (async () => {
      const failure = await result;
      if (getKey() !== key) {
        beforeRerun?.();
        await run();
      } else if (failure) {
        throw failure.error;
      }
    })();
    speculativeSteps.add(settled);
    return settled;
  };
}

// Stops the speculative steps that can be interrupted
let speculationAbort: AbortController | undefined;
/**
 * Run a build that starts speculative steps. When it fails, it waits for the
 * steps that are still running: they must not be left writing their outputs
 * after this process exits, when the next build may already be running.
 */
async function withSpeculativeSteps(build: () => Promise<void>) {
  speculationAbort = new AbortController();
  try {
    await build();
  } catch (error) {
    speculationAbort.abort();
    throw error;
  } finally {
    await Promise.allSettled(speculativeSteps);
    speculativeSteps.clear();
  }
}

/**
 * Like `speculate`, for a step that runs `tsc -b`: its second run must not
 * be misled by the state that the first run left.
 */
function speculateTsc(getKey: () => string, run: () => Promise<unknown>) {
  // Some file systems round the modification times down, up to 2 seconds
  const start = Date.now() - 2000;
  const fromScratch = !fs.existsSync("dts");
  return speculate(getKey, run, () => {
    if (fromScratch) {
      // The declarations that an incremental build emits can differ from
      // those of a full build, in the order of the members of the inferred
      // union types. Build from scratch again, as if the first run did not
      // happen.
      fs.rmSync("dts", { recursive: true, force: true });
      for (const file of fs.globSync([
        "tsconfig.tsbuildinfo",
        "*/*/tsconfig.tsbuildinfo",
      ])) {
        fs.rmSync(file);
      }
      return;
    }
    // `tsc -b` trusts the modification times: it does not read again a source
    // that is older than the build info of its project. When a source was
    // written after the first run read it and before that run wrote the build
    // info, the second run would miss the change. Mark every source that was
    // written since the first run started as modified again, so that the
    // second run compares its contents with what the first run read.
    const now = new Date();
    for (const pkg of allPackages) {
      for (const file of getPackageSources(pkg).keys()) {
        // A package without sources is listed as its missing `src` folder
        const stat = fs.statSync(file, { throwIfNoEntry: false });
        if (stat && stat.mtimeMs >= start) fs.utimesSync(file, now, now);
      }
    }
  });
}

async function generateHelpers(
  generator: string,
  dest: string,
  filename: string,
  message: string
) {
  const { default: generateCode } = await import(generator);
  const output = path.posix.join(dest, filename);
  const result = await formatCode(await generateCode(filename), output);
  cache.writeIfChanged(output, result);
  return { output, message };
}

/**
 * Runs the generators of `title` in parallel, folding their logs into a group
 */
function generateFiles(
  title: string,
  generators: (() => Promise<{ output: string; message: string }>)[]
) {
  return logGroup(
    `Generating ${title}`,
    () => `Generated ${title}`,
    status => {
      let done = 0;
      return Promise.all(
        generators.map(async generate => {
          const { output, message } = await generate();
          if (status) {
            status(`${++done}/${generators.length} ${message}`);
          } else {
            log(`${styleText("green", "✔")} Generated ${message}`);
          }
          return output;
        })
      );
    }
  );
}

/**
 * Run the generators of source files. Unchanged files keep their mtime, so
 * that they are not compiled again.
 */
function cachedGenerate(
  name: string,
  run: () => Promise<string[]>,
  needsLib = true
) {
  return cachedStep(
    `generate-${name}`,
    () =>
      cache.digest("generate", name, getToolchainDigest(), digestAllSources()),
    run,
    { needsLib }
  );
}

type TypesHelperKind =
  "asserts" | "ast-types" | "builders" | "constants" | "validators";

function generateTypeHelpers(
  helperKind: TypesHelperKind,
  filename = "index.ts"
) {
  return generateHelpers(
    `./packages/babel-types/scripts/generators/${helperKind}.ts`,
    `./packages/babel-types/src/${helperKind}/generated/`,
    filename,
    `@babel/types -> ${helperKind}`
  );
}

type TraverseHelperKind = "asserts" | "validators" | "visitor-types";

function generateTraverseHelpers(helperKind: TraverseHelperKind, outBase = "") {
  return generateHelpers(
    `./packages/babel-traverse/scripts/generators/${helperKind}.ts`,
    `./packages/babel-traverse/src/${outBase}/generated/`,
    `${helperKind}.d.ts`,
    `@babel/traverse -> ${helperKind}`
  );
}

function generateHelperGlobalsData(filename: string) {
  return generateHelpers(
    `./packages/babel-helper-globals/scripts/generate.mjs`,
    `./packages/babel-helper-globals/data/`,
    filename,
    `@babel/helper-globals -> ${filename}`
  );
}

async function applyBabelToSource(
  inputCode: string,
  filename: string,
  options: any
) {
  const { transformAsync } = await import("@babel/core");
  return transformAsync(inputCode, {
    configFile: false,
    filename,
    ...options,
    parserOpts: {
      tokens: true,
      ...options?.parserOpts,
    },
    generatorOpts: {
      retainLines: true,
      experimental_preserveFormat: true,
      ...options?.generatorOpts,
    },
  }).then(res => formatCode(res!.code!, filename));
}

function applyBabelToGlob(glob: any, options: any) {
  const promises = [];

  const ac = new AbortController();

  for (const file of glob) {
    promises.push(
      fs.promises
        .readFile(file, "utf-8")
        .then(code => {
          ac.signal.throwIfAborted();
          return applyBabelToSource(code, file, options);
        })
        .then(transformedCode => {
          ac.signal.throwIfAborted();
          return fs.promises.writeFile(file, transformedCode);
        })
    );
  }

  return Promise.all(promises).catch(err => {
    ac.abort();
    throw err;
  });
}

const kebabToCamel = (str: string) =>
  str.replace(/-[a-z]/g, c => c[1].toUpperCase());

/**
 * Run a Node.js script in a child process, so that it can run in parallel with
 * the other tasks
 */
function runNodeScript(args: string[], cwd?: string, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd,
      stdio: pipeChildOutput ? ["inherit", "pipe", "pipe"] : "inherit",
      env: pipeChildOutput ? pipedChildEnv() : undefined,
      signal,
    });
    child.stdout?.pipe(process.stdout);
    child.stderr?.pipe(process.stderr);
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) {
        resolve();
      } else {
        const command = `node ${args.join(" ")}`;
        reject(
          new Error(
            signal
              ? `${command} was killed by ${signal}`
              : `${command} exited with code ${code}`
          )
        );
      }
    });
  });
}

async function generateStandalone() {
  log("Generating @babel/standalone files");
  const pluginConfig = JSON.parse(
    fs.readFileSync(babelStandalonePluginConfigGlob, "utf8")
  );
  let imports = ``;
  let exportDecls = "";
  let exportsList = "";
  let allList = "";

  for (const plugin of pluginConfig.noopPlugins) {
    const camelPlugin = kebabToCamel(plugin);
    exportDecls += `${camelPlugin} = makeNoopPlugin(),`;
    allList += `"${plugin}": ${camelPlugin},`;
  }

  for (const plugin of pluginConfig.externalPlugins) {
    const camelPlugin = kebabToCamel(plugin);
    imports += `import ${camelPlugin} from "@babel/plugin-${plugin}";`;
    exportsList += `${camelPlugin},`;
    allList += `"${plugin}": ${camelPlugin},`;
  }

  if (exportDecls) {
    imports = `import makeNoopPlugin from "../make-noop-plugin.ts";` + imports;
    exportDecls = `export const ${exportDecls.slice(0, -1)}`;
  }
  const fileContents = `/*
   * This file is auto-generated! Do not modify it directly.
   * To re-generate run 'make gulp generate-standalone'
   */
  ${imports}
  ${exportDecls};
  export {${exportsList}};
  export const all: Record<string, any> = {${allList}};`;
  const dest = "packages/babel-standalone/src/generated/plugins.ts";
  cache.writeIfChanged(dest, await formatCode(fileContents, dest));
  return [dest];
}

async function createWorker(useWorker: boolean, files: number): Promise<any> {
  const numWorkers = Math.min(
    Math.ceil(Math.max(cpus().length, 1) / 2) - 1,
    // Starting a worker is not worth it for a few files
    Math.ceil(files / 16)
  );
  if (
    numWorkers === 0 ||
    !useWorker ||
    // For some reason, on CircleCI the workers hang indefinitely.
    process.env.CIRCLECI
  ) {
    return import("./babel-worker.ts");
  }
  const { Worker: JestWorker } = await import("jest-worker");
  const worker = new JestWorker(new URL("./babel-worker.ts", import.meta.url), {
    enableWorkerThreads: true,
    numWorkers,
    exposedMethods: ["transform"],
    forkOptions: { env: pipedChildEnv() },
  });

  worker.getStdout().pipe(process.stdout);
  worker.getStderr().pipe(process.stderr);
  return worker;
}

/**
 * Check if the source file needs to be compiled based on its modification time
 * compared to the destination file.
 * If the destination file does not exist, it will return true to indicate that
 * compilation is needed.
 * If the source file does not exist (it was removed or renamed after the glob
 * was expanded, e.g. in watch mode), it will return false.
 */
function needCompile(src: string, dest: string): boolean {
  const srcStat = fs.statSync(src, { throwIfNoEntry: false });
  if (!srcStat) return false;
  const destStat = fs.statSync(dest, { throwIfNoEntry: false });
  return !destStat || srcStat.mtimeMs >= destStat.mtimeMs;
}

/**
 * @param incremental Only compile the files that are newer than their output.
 * It is meant for the watch mode: the process is long-lived and the sources
 * change while it's running, so it does not use the build cache.
 */
async function buildBabel(
  useWorker: boolean,
  ignore: PackageInfo[] = [],
  incremental = !cache.enabled
) {
  libSources = undefined;
  const sources = incremental ? undefined : digestAllSources();
  // Check what needs to be compiled here rather than in the workers, so that
  // an up-to-date file doesn't need a worker round trip.
  const files: { file: string; dest: string; key: string | null }[] = [];
  for (const file of globDefaultSources()) {
    if (ignore.some(pkg => file.startsWith(`${pkg.src}/`))) {
      continue;
    }

    // @example ./packages/babel-parser/src/index.js
    const dest = "./" + mapSrcToLib(file);
    if (incremental) {
      if (needCompile(file, dest)) files.push({ file, dest, key: null });
    } else {
      const key = getLibKey(file);
      if (!cache.restoreFile("file-lib", key, dest)) {
        files.push({ file, dest, key });
      }
    }
  }
  if (files.length === 0) {
    libSources = sources;
    return;
  }

  const count = `${files.length} file${files.length === 1 ? "" : "s"}`;
  const results = await logGroup(
    `Compiling ${count}`,
    (results: PromiseSettledResult<string>[]) => {
      const failed = results.filter(r => r.status === "rejected").length;
      return failed === 0
        ? `Compiled ${count}`
        : `Failed to compile ${failed} of ${count}`;
    },
    async status => {
      const worker = await createWorker(useWorker, files.length);
      let done = 0;
      try {
        return await Promise.allSettled(
          files.map(async ({ file, dest }): Promise<string> => {
            try {
              return await worker.transform(file, dest, !!status);
            } finally {
              status?.(`${++done}/${files.length} '${file}'`);
            }
          })
        );
      } finally {
        // Wait for the workers to exit, so that their logs are in the group
        await worker.end?.();
      }
    }
  );

  // If a file, or anything else that its output depends on, changed while it
  // was compiled, its key changed too: the output must not be cached.
  if (!incremental) invalidateSources();
  results.forEach((result, i) => {
    if (result.status === "rejected") {
      if (process.env.WATCH_SKIP_BUILD) {
        console.error(result.reason);
      } else {
        throw result.reason;
      }
    } else {
      const { file, key } = files[i];
      if (key !== null && getLibKey(file) === key) {
        cache.storeFile("file-lib", key, result.value);
      }
    }
  });
  if (!incremental && digestAllSources() === sources) libSources = sources;
}

/**
 * Resolve a nested dependency starting from the given file
 */
function resolveChain(baseUrl: string, ...packages: string[]) {
  const require = createRequire(baseUrl);

  return packages.reduce(
    (base, pkg) =>
      path.dirname(require.resolve(pkg + "/package.json", { paths: [base] })),
    path.dirname(fileURLToPath(baseUrl))
  );
}

const regenerateUnicodePropertiesDir = resolveChain(
  import.meta.url,
  "./packages/babel-helper-create-regexp-features-plugin",
  "regexpu-core",
  "regenerate-unicode-properties"
);

/**
 * regexpu-core loads its Unicode data with
 * require(`regenerate-unicode-properties/${path}.js`). At runtime,
 * @rollup/plugin-commonjs resolves such a dynamic require by walking up the
 * importer's real path, while dynamicRequireTargets are registered under their
 * real paths. With the pnpm linker the two packages live in separate
 * node_modules/.store entries, so that walk never finds the data. Make the
 * require relative to the real location of regenerate-unicode-properties.
 */
function rollupRegexpuCoreDynamicRequire(): Plugin {
  const regexpuCoreDir = resolveChain(
    import.meta.url,
    "./packages/babel-helper-create-regexp-features-plugin",
    "regexpu-core"
  );
  const rewritePattern = path.join(regexpuCoreDir, "rewrite-pattern.js");
  let relativeDir = path
    .relative(regexpuCoreDir, regenerateUnicodePropertiesDir)
    .replace(/\\/g, "/");
  if (!relativeDir.startsWith(".")) relativeDir = "./" + relativeDir;

  return {
    name: "babel-regexpu-core-dynamic-require",
    transform(code, id) {
      if (id !== rewritePattern) return;
      const specifier = "require(`regenerate-unicode-properties/";
      if (!code.includes(specifier)) {
        throw new Error(
          `${id} no longer contains ${specifier}, update rollupRegexpuCoreDynamicRequire()`
        );
      }
      return {
        code: code.replaceAll(specifier, `require(\`${relativeDir}/`),
        map: null,
      };
    },
  };
}

// If this build is part of a pull request, include the pull request number in
// the version number.
let versionSuffix = "";
const prNumber =
  process.env.CIRCLE_PR_NUMBER ||
  process.env.CIRCLE_PULL_REQUEST?.match(/\/pull\/(\d+)\/?$/)?.[1];
if (prNumber && /^\d+$/.test(prNumber)) {
  versionSuffix = `+pr.${prNumber}`;
}

const babelVersion =
  require("./packages/babel-core/package.json").version + versionSuffix;

function getRollupKind(pkg: PackageInfo) {
  return `rollup-${path.basename(pkg.src)}`;
}

let workspacePackages: Map<string, string> | undefined;
/**
 * The packages that can be part of the bundle of a package, other than itself:
 * its dependencies are external, but not its devDependencies.
 */
function getBundledPackages(pkgJSON: any) {
  workspacePackages ??= new Map(
    allPackages.map(pkg => [
      JSON.parse(fs.readFileSync(`${pkg}/package.json`, "utf8")).name,
      pkg,
    ])
  );
  return Object.keys(pkgJSON.devDependencies ?? {})
    .filter(name => workspacePackages!.has(name))
    .map(name => workspacePackages!.get(name)!);
}

/**
 * The folders of a package, other than `src`, that can be part of its bundle
 * @example ["packages/babel-node/data"]
 */
function getBundledFolders(src: string) {
  return fs
    .readdirSync(src, { withFileTypes: true })
    .filter(
      entry =>
        entry.isDirectory() &&
        !["lib", "node_modules", "scripts", "src", "test"].includes(entry.name)
    )
    .map(entry => `${src}/${entry.name}`);
}

function getRollupKey(pkg: PackageInfo, buildStandalone?: boolean) {
  const { src, format, inputs, dest, name, filename, envName } = pkg;
  return cache.digest(
    "rollup",
    getToolchainDigest(),
    JSON.stringify([src, format, inputs, dest, name, filename, envName]),
    // Every package is bundled in @babel/standalone. The other bundles only
    // contain files from their own package and from its devDependencies:
    // checkBundleInputs verifies it.
    ...(buildStandalone
      ? [digestAllSources()]
      : [
          digestSources([src, ...getBundledPackages(pkg.pkgJSON)]),
          digestFiles(cache.expandFiles(getBundledFolders(src))),
        ])
  );
}

const realMonorepoRoot = fs.realpathSync(monorepoRoot);
/**
 * Check that the files of a bundle are part of its build cache key.
 */
function checkBundleInputs(
  files: readonly string[],
  src: string,
  pkgJSON: any,
  buildStandalone?: boolean
) {
  const sources = (
    buildStandalone ? allPackages : [src, ...getBundledPackages(pkgJSON)]
  ).map(pkg => `${pkg}/src/`);
  const folders = (
    buildStandalone ? extraInputFolders : getBundledFolders(src)
  ).map(folder => `${folder}/`);

  for (const file of files) {
    let realFile;
    try {
      realFile = fs.realpathSync(file);
    } catch {
      // A virtual module
      continue;
    }
    const relative = path
      .relative(realMonorepoRoot, realFile)
      .replaceAll("\\", "/");
    if (
      // The dependencies are covered by yarn.lock
      /(?:^|\/)node_modules\//.test(relative) ||
      sources.some(dir => relative.startsWith(dir)) ||
      folders.some(dir => relative.startsWith(dir)) ||
      (buildStandalone &&
        (compatDataEntry.test(relative) ||
          // The scripts are part of the toolchain digest
          /^packages\/[^/]+\/scripts\//.test(relative)))
    ) {
      continue;
    }
    throw new Error(
      `'${relative}' is bundled in '${src}', but it is not part of the build cache key of the bundle.`
    );
  }
}

async function buildRollup(packages: PackageInfo[], buildStandalone?: boolean) {
  const [
    { rollup },
    { babel: rollupBabel, getBabelOutputPlugin },
    { default: rollupCommonJs },
    { default: rollupJson },
    { default: rollupPolyfillNode },
    { default: rollupNodeResolve },
    { default: rollupReplace },
    { default: rollupTerser },
  ] = await Promise.all([
    import("rollup"),
    import("@rollup/plugin-babel"),
    import("@rollup/plugin-commonjs"),
    import("@rollup/plugin-json"),
    import("rollup-plugin-polyfill-node"),
    import("@rollup/plugin-node-resolve"),
    import("@rollup/plugin-replace"),
    import("@rollup/plugin-terser"),
  ]);

  // The Babel plugin compiles the modules in worker threads. An instance is
  // shared by all the bundles, so that they share its worker pool.
  const babelPlugins = new Map<string, Plugin>();
  function getBabelPlugin(envName: string) {
    let plugin = babelPlugins.get(envName);
    if (!plugin) {
      plugin = rollupBabel({
        envName,
        babelHelpers: "bundled",
        configFile: "./babel.config.ts",
        extensions: [".ts", ".js", ".mjs", ".cjs"],
        ignore: ["packages/babel-runtime/helpers/*.js"],
        // The config is known to be compatible with rollup: don't compile
        // an extra test file for every module.
        skipPreflightCheck: true,
        sourceMaps: false,
        // For some reason, on CircleCI the workers hang indefinitely.
        parallel: !process.env.CIRCLECI,
      });
      // The plugin terminates its workers when a bundle is closed, which
      // rollup also does when it fails: the other bundles still need them.
      delete plugin.closeBundle;
      cacheBabelPlugin(plugin, envName);
      babelPlugins.set(envName, plugin);
    }
    return plugin;
  }

  // module id -> [cache key, compiled code]
  type CompiledModules = Map<string, [string, string]>;
  const compiledModules = new Map<Plugin, CompiledModules>();
  /**
   * Cache the modules compiled by Babel, so that when a source file changes
   * the bundles that contain it only compile that file.
   */
  function cacheBabelPlugin(plugin: Plugin, envName: string) {
    const transform = plugin.transform as {
      handler: (code: string, id: string) => Promise<{ code: string } | null>;
    };
    const { handler } = transform;
    const modules: CompiledModules = new Map();
    compiledModules.set(plugin, modules);
    transform.handler = async function (code, id) {
      const file = path.relative(monorepoRoot, id).replaceAll("\\", "/");
      // The modules whose path in the repository is not known can't be
      // matched with the other sources that their output depends on.
      if (file.startsWith("../") || path.isAbsolute(file)) {
        return handler.call(this, code, id);
      }
      const key = cache.digest(
        "rollup-module",
        getToolchainDigest(),
        envName,
        file,
        code,
        digestConfigInputs(file)
      );
      // The first character tells if the module is ignored by Babel
      const cached = cache.readFile("file-rollup-module", key);
      if (cached !== null) {
        return cached.startsWith("1")
          ? { code: cached.slice(1), map: null }
          : null;
      }
      const result = await handler.call(this, code, id);
      modules.set(id, [key, result ? `1${result.code}` : "0"]);
      return result;
    };
  }

  // Wait for every bundle before terminating the worker pool, even when one of
  // them fails: the plugin only terminates it when a bundle or a watcher is
  // closed.
  const toolchain = getToolchainDigest();
  const stores: (() => void)[] = [];
  const results = await Promise.allSettled(
    packages.map(async pkg => {
      let moduleIds: readonly string[] = [];
      const valid = await cachedStep(
        getRollupKind(pkg),
        () => getRollupKey(pkg, buildStandalone),
        async () => {
          const result = await bundlePackage(pkg);
          moduleIds = result.moduleIds;
          return result.outputs;
        },
        {
          packages: buildStandalone
            ? undefined
            : [pkg.src, ...getBundledPackages(pkg.pkgJSON)],
          deferred: stores,
        }
      );
      if (!valid) return;
      // Nothing that the modules of this bundle are compiled from changed
      // while it was built
      stores.push(() => {
        for (const modules of compiledModules.values()) {
          for (const id of moduleIds) {
            const compiled = modules.get(id);
            if (compiled) cache.storeFile("file-rollup-module", ...compiled);
          }
        }
      });
    })
  );
  // The sources of each bundle have been checked when it was done, but not
  // the configuration files that are shared by all the bundles.
  invalidateSources();
  if (getToolchainDigest() === toolchain) {
    for (const store of stores) store();
  }
  await Promise.all(
    Array.from(babelPlugins.values(), plugin =>
      (plugin.closeWatcher as () => Promise<void>)()
    )
  );
  for (const result of results) {
    if (result.status === "rejected") throw result.reason;
  }

  async function bundlePackage({
    src,
    format,
    inputs,
    dest,
    name,
    filename,
    envName = "rollup",
    pkgJSON,
  }: PackageInfo): Promise<{
    outputs: string[];
    moduleIds: readonly string[];
  }> {
    const version = pkgJSON.version + versionSuffix;
    const { dependencies = {}, peerDependencies = {}, imports = {} } = pkgJSON;
    const external = [
      ...Object.keys(dependencies),
      ...Object.keys(peerDependencies),
      ...Object.keys(imports),
      "kexec",
    ];

    log(`Compiling '${styleText("cyan", inputs.join(", "))}' with rollup ...`);
    const bundle = await rollup({
      input: Object.fromEntries(
        inputs.map(inputName => [
          filename ||
            // ./packages/babel-foo/src/bar/baz.ts -> bar/baz.js
            inputName
              .replaceAll("\\", "/")
              .split("/")
              .slice(4)
              .join("/")
              .replace(/(\.[cm]?)ts$/, "$1js"),
          inputName,
        ])
      ),
      external: buildStandalone
        ? []
        : (id: string) => {
            return external.some(v => id === v || id.startsWith(v + "/"));
          },
      onwarn(warning, warn) {
        switch (warning.code) {
          case "CIRCULAR_DEPENDENCY":
          case "SOURCEMAP_ERROR": // Rollup warns about the babel-polyfills source maps
          case "INCONSISTENT_IMPORT_ATTRIBUTES": // @rollup/plugin-commonjs transforms require("...json") to an import without attributes
            return;
          case "UNUSED_EXTERNAL_IMPORT":
            warn(warning);
            return;
          case "MISSING_EXPORT": {
            const exporter = warning.exporter!.replace(/\\/g, "/");
            const specifier = warning.id!.replace(/\\/g, "/");
            // Rollup warns about using babel.default, for example at
            // https://npmx.dev/package-code/babel-plugin-polyfill-corejs3/v/1.0.0-rc.2/lib%2Findex.js#L489
            // https://npmx.dev/package-code/@babel/helper-define-polyfill-provider/v/1.0.0-rc.2/lib%2Findex.browser.js#L792
            // We can safely ignore this warning, and let Rollup replace it with undefined.
            if (
              (exporter.endsWith("packages/babel-core/src/index.ts") ||
                exporter.endsWith(
                  "packages/babel-standalone/src/plugin-utils-shim.ts"
                )) &&
              warning.binding === "default" &&
              [
                "@babel/helper-define-polyfill-provider",
                "babel-plugin-polyfill-corejs3",
                "babel-plugin-polyfill-regenerator",
              ].some(pkg => specifier.includes(pkg))
            ) {
              return;
            }
            break;
          }
          case "EMPTY_BUNDLE":
            if (
              warning.names?.length === 1 &&
              warning.names[0] === "babel-helpers-in-memory.js"
            ) {
              // babel-helpers-in-memory.js is an empty file for jest v8 coverage provider
              return;
            }
        }

        // We use console.warn here since it prints more info than just "warn",
        // in case we want to stop throwing for a specific message.
        console.warn(warning);

        // https://github.com/babel/babel/pull/12011#discussion_r540434534
        throw new Error("Rollup aborted due to warnings above");
      },
      plugins: [
        buildStandalone && rollupStandaloneInternals(),
        buildStandalone && rollupRegexpuCoreDynamicRequire(),
        rollupBabelSource(),
        process.env.STRIP_BABEL_VERSION_FLAG &&
          rollupDependencyCondition(bool(process.env.BABEL_9_BREAKING)),
        rollupReplace({
          preventAssignment: true,
          sourceMap: false,
          values: {
            ...(buildStandalone
              ? {
                  "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV),
                }
              : {}),
            BABEL_VERSION: JSON.stringify(babelVersion),
            VERSION: JSON.stringify(version),
          },
        }),
        rollupCommonJs({
          include: [
            // Bundle node_modules only when building standalone
            buildStandalone
              ? /node_modules/
              : "./node_modules/.store/*/package/*.js",
            "packages/babel-runtime/regenerator/**",
            "packages/babel-runtime/helpers/*.js",
            "packages/babel-preset-env/data/*.js",
            // Rollup doesn't read export maps, so it loads the cjs fallback
            "packages/babel-compat-data/*.js",
            // Used by @babel/standalone
            "packages/babel-compat-data/scripts/data/legacy-plugin-aliases.js",
            "packages/*/src/**/*.cjs",
          ],
          dynamicRequireTargets: buildStandalone
            ? [
                // https://github.com/mathiasbynens/regexpu-core/blob/ffd8fff2e31f4597f6fdfee75d5ac1c5c8111ec3/rewrite-pattern.js#L48
                path
                  .relative(monorepoRoot, regenerateUnicodePropertiesDir)
                  .replace(/\\/g, "/") + "/**/*.js", // Must be posix path in rollup 3
              ]
            : undefined,
          sourceMap: false,
          // Never delegate to the native require()
          ignoreDynamicRequires: false,
          // Align with the Node.js behavior
          defaultIsModuleExports: true,
        }),
        getBabelPlugin(envName),
        buildStandalone && {
          resolveId: {
            order: "post",
            // This is needed because @jridgewell's packages always use
            // the UMD version when targeting browsers, but we need to use
            // the ESM version so that it can be bundled.
            handler(importee: string) {
              if (/@jridgewell[\\/].*\.umd\.js$/.test(importee)) {
                return importee.slice(0, -".umd.js".length) + ".mjs";
              }
            },
          },
        },
        rollupNodeResolve({
          extensions: [".ts", ".js", ".mjs", ".cjs", ".json"],
          browser: buildStandalone,
          // Used in some package.json#imports
          exportConditions: buildStandalone
            ? ["babel-src", "browser"]
            : ["babel-src"],
          // It needs to be set to 'false' when using rollupNodePolyfills
          // https://github.com/rollup/plugins/issues/772
          preferBuiltins: !buildStandalone,
        }),
        rollupJson(),
        ["packages/babel-parser", "packages/babel-generator"].includes(src) &&
          getBabelOutputPlugin({
            configFile: false,
            babelrc: false,
            sourceMaps: false,
            generatorOpts: {
              compact: false,
            },
            plugins: [
              function babelPluginInlineConstNumericObjects({ types: t }) {
                return {
                  visitor: {
                    VariableDeclarator(path) {
                      const { node } = path;
                      if (
                        !t.isIdentifier(node.id) ||
                        !t.isObjectExpression(node.init)
                      ) {
                        return;
                      }

                      const binding = path.scope.getBinding(node.id.name)!;
                      if (!binding.constant) return;

                      const vals = new Map();
                      for (const { key, value } of node.init
                        .properties as types.ObjectProperty[]) {
                        if (!t.isIdentifier(key)) return;
                        if (
                          !t.isNumericLiteral(value) &&
                          !(
                            t.isUnaryExpression(value, { operator: "-" }) &&
                            t.isNumericLiteral(value.argument)
                          )
                        ) {
                          return;
                        }
                        vals.set(key.name, value);
                      }

                      let all = true;
                      binding.referencePaths.forEach(({ parentPath }) => {
                        const { node } = parentPath;
                        if (
                          !t.isMemberExpression(node) ||
                          !t.isIdentifier(node.property) ||
                          node.computed ||
                          !vals.has(node.property.name)
                        ) {
                          all = false;
                        }
                      });

                      if (all) {
                        binding.referencePaths.forEach(({ parentPath }) => {
                          const { node } = parentPath;
                          parentPath.replaceWith(
                            // @ts-expect-error checked above
                            t.cloneNode(vals.get(node.property.name))
                          );
                        });
                        path.remove();
                      }
                    },
                  },
                };
              } satisfies PluginItem,
            ],
          }),
        buildStandalone &&
          rollupPolyfillNode({
            include: "**/*.{js,mjs,cjs,ts}",
            sourceMap: false,
          }),
        // https://github.com/babel/babel/issues/14301
        buildStandalone &&
          rollupReplace({
            preventAssignment: false,
            sourceMap: false,
            delimiters: ["", ""],
            values: {
              "return require.resolve(path);":
                "throw new Error('Babel internal error');",
            },
          }),
      ].filter(Boolean) as InputPluginOption[],
    });
    if (cache.enabled) {
      checkBundleInputs(bundle.watchFiles, src, pkgJSON, buildStandalone);
    }
    const moduleIds = bundle.watchFiles;

    const outputDir = path.posix.join(src, dest);
    const { output } = await bundle.write({
      esModule: true,
      hoistTransitiveImports: false,
      minifyInternalExports: false,
      freeze: false,
      generatedCode: buildStandalone ? "es5" : "es2015",
      dir: path.join(src, dest),
      entryFileNames: "[name]",
      chunkFileNames: "[name]-shared.js",
      format,
      importAttributesKey: "with",
      name,
      exports: "named",
      interop(id) {
        if (!id) return "default";
        // We have manually applied commonjs-esm interop to the source
        // for library not in this monorepo
        // https://github.com/babel/babel/pull/12795
        if (!id.startsWith("@babel/")) return "default";

        // Some syntax plugins have been archived
        if (id.includes("plugin-syntax")) {
          const srcPath = path.join(
            path.dirname(fileURLToPath(import.meta.url)),
            "/packages/" + id.replace("@babel/", "babel-")
          );
          if (!fs.existsSync(srcPath)) return "default";
        }

        if (id.includes("@babel/preset-modules")) {
          return "default";
        }

        return "auto";
      },
    });

    const outputs = output.map(chunk =>
      path.posix.join(outputDir, chunk.fileName)
    );

    // Only minify @babel/standalone
    if (!buildStandalone) {
      return { outputs, moduleIds };
    }

    if (!filename) {
      throw new Error("filename is required for babel-standalone");
    }

    const outputFile = path.join(src, dest, filename);

    if (!process.env.IS_PUBLISH) {
      log(
        styleText(
          "yellow",
          `Skipped minification of '${styleText(
            "cyan",
            outputFile
          )}' because not publishing`
        )
      );
      return { outputs, moduleIds };
    }
    log(`Minifying '${styleText("cyan", outputFile)}'...`);

    const { output: minified } = await bundle.write({
      entryFileNames: filename.replace(/\.js$/, ".min.js"),
      dir: path.join(src, dest),
      format,
      esModule: true,
      interop: "compat",
      name,
      exports: "named",
      plugins: [
        rollupTerser({
          // workaround https://bugs.webkit.org/show_bug.cgi?id=212725
          format: {
            ascii_only: true,
          },
          maxWorkers: process.env.CIRCLECI ? 1 : undefined,
        }),
      ],
    });
    return {
      outputs: outputs.concat(
        minified.map(chunk => path.posix.join(outputDir, chunk.fileName))
      ),
      moduleIds,
    };
  }
}

async function buildRollupDts(
  input: string,
  output: string,
  banner: string,
  packageName: string
) {
  log(`Bundling '${styleText("cyan", output)}' with rollup ...`);
  const [{ rollup }, { default: rollupDts }] = await Promise.all([
    import("rollup"),
    import("rollup-plugin-dts"),
  ]);

  let external;
  let imports;
  if (packageName) {
    const pkgJSON = require("./" + packageName + "/package.json");
    const {
      dependencies = {},
      devDependencies = {},
      peerDependencies = {},
    } = pkgJSON;
    external = [
      pkgJSON.name,
      ...Object.keys(dependencies),
      ...Object.keys(peerDependencies),
      // TODO: These should all be moved to dependencies
      ...Object.keys(devDependencies),
    ].map(dep => new RegExp(`^${dep}(?:/.+)?$`));

    imports = pkgJSON.imports;
  }

  const bundle = await rollup({
    input,
    plugins: (
      [
        {
          name: "rollup-babel-internal-define-BABEL_8_BREAKING",
          transform: code =>
            code.replace(
              /type BABEL_8_BREAKING\s*=\s*boolean/g,
              `type BABEL_8_BREAKING = true`
            ),
        },
        rollupDts(),
        imports && {
          name: "resolve-dts-package.json-imports",
          resolveId: {
            order: "post",
            handler(importee: string, importer: string | undefined) {
              if (importer && importee.startsWith("#")) {
                const mapped = imports?.[importee]?.types?.replace(
                  "/lib/",
                  "/src/"
                );
                if (mapped) {
                  return require.resolve(`./dts/${packageName}/${mapped}`);
                }
                return null;
              }
            },
          },
        },
      ] satisfies InputPluginOption
    ).filter(Boolean),
    external,
    onwarn(warning) {
      if (warning.code === "UNUSED_EXTERNAL_IMPORT") {
        // Type imports become unused when the declarations using them are
        // tree-shaken, and rollup drops them from the output.
        return;
      }
      if (warning.code === "UNRESOLVED_IMPORT" && warning.exporter === "vm") {
        // TODO: We probably need @types/node
        return;
      }
      console.warn(warning);
    },
  });

  await bundle.write({
    file: output,
    format: "es",
    banner,
  });
}

async function buildPackagesDts(packages: string[]) {
  await Promise.all(
    packages.map(async packageName => {
      const input = `${mapToDts(packageName)}/src/index.d.ts`;
      const output = `${packageName}/lib/index.d.ts`;
      await buildRollupDts(input, output, "", packageName);
    })
  );
}

const parserDts = "packages/babel-parser/typings/babel-parser.d.ts";

async function buildBabelParserDts() {
  await buildRollupDts(
    "packages/babel-parser/typings/babel-parser.source.d.ts",
    parserDts,
    "// This file is auto-generated! Do not modify it directly.\n" +
      "// Run `make bundle-babel-parser-dts` to re-generate it.\n" +
      // @typescript-eslint/no-redundant-type-constituents can be removed once we drop the IF_BABEL_7 type
      "/* eslint-disable @typescript-eslint/consistent-type-imports, @typescript-eslint/no-redundant-type-constituents */",
    "packages/babel-parser"
  );

  const { patchErrorInfo } =
    await import("./packages/babel-parser/scripts/build-error-info.ts");
  patchErrorInfo(parserDts);
  await buildRollupDts(parserDts, parserDts, "", "packages/babel-parser");
  fs.writeFileSync(
    parserDts,
    await formatCode(fs.readFileSync(parserDts, "utf8"), parserDts)
  );
}

function* packagesIterator(exclude: Set<string>) {
  for (const packageDir of ["packages", "codemods", "eslint"]) {
    for (const dir of fs.readdirSync(new URL(packageDir, import.meta.url))) {
      const src = `${packageDir}/${dir}`;
      if (exclude.has(dir)) continue;
      if (!fs.existsSync(new URL(`${src}/package.json`, import.meta.url))) {
        continue;
      }
      yield src;
    }
  }
}

type DeepStringsObject = null | string | { [key: string]: DeepStringsObject };

function* getPackageExports(
  exports: DeepStringsObject,
  conditions: Set<string>,
  pathFilter: RegExp
): IterableIterator<string> {
  if (typeof exports === "string") {
    if (pathFilter.test(exports)) yield exports;
  } else if (exports !== null) {
    for (const [key, value] of Object.entries(exports)) {
      if (conditions.has(key) || key.startsWith(".") || key.startsWith("#")) {
        yield* getPackageExports(value, conditions, pathFilter);
      }
    }
  }
}

function* libBundlesIterator(): IterableIterator<PackageInfo> {
  const extraPackagesEntries = new Map<string, string[]>([
    ["babel-build-external-helpers", ["./lib/babel-build-external-helpers.js"]],
    ["babel-cli", ["./lib/babel/index.js"]],
    [
      "babel-helper-transform-fixture-test-runner",
      ["./lib/babel-helpers-in-memory.js", "./lib/exit-loader.cjs"],
    ],
    ["babel-node", ["./lib/babel-node.js", "./lib/_babel-node.js"]],
    ["babel-register", ["./lib/worker/index.js"]],
    ["babel-eslint-parser", ["./lib/worker/index.js"]],
  ]);
  const jsPackages = new Set([
    // kept `jsPackages` as-is. Pending migration of other js packages such as babel/preset-modules
    "babel-preset-modules",
  ]);
  const noBundle = new Set([
    // No need to bundle JSON files
    "babel-compat-data",
    "babel-helper-globals",
    // babel-standalone is handled by rollup-babel-standalone task
    "babel-standalone",
    // Many entry points
    "babel-runtime",
    "babel-runtime-corejs3",
  ]);
  for (const src of packagesIterator(noBundle)) {
    const pkgJSON = JSON.parse(
      fs.readFileSync(new URL(`${src}/package.json`, import.meta.url), "utf-8")
    );
    if (pkgJSON.private) {
      // Skip private packages since they are not meant to be consumed by users
      continue;
    }
    const entryPoints = Array.from(
      getPackageExports(
        pkgJSON.exports,
        new Set(["browser", "default"]),
        /\.(?:js|mjs|cjs)$/
      )
    );
    if (entryPoints.length) {
      if (pkgJSON.imports) {
        entryPoints.push(
          ...getPackageExports(
            pkgJSON.imports,
            new Set(["browser", "default"]),
            /\.(?:js|mjs|cjs)$/
          )
        );
      }
    }
    const packageName = path.posix.basename(src);
    if (extraPackagesEntries.has(packageName)) {
      entryPoints.push(...extraPackagesEntries.get(packageName)!);
    }

    if (!entryPoints.length) {
      throw new Error("Please specify the entry points for package: " + src);
    }

    const inputs = entryPoints.map(lib => {
      // Prefix `./` to make it explicitly a relative path, otherwise rollup will
      // try to resolve `eslint/babel-eslint-parser` from node_modules
      const input = "./" + path.join(src, lib.replace("/lib/", "/src/"));
      if (jsPackages.has(packageName)) {
        return input;
      }
      return input.replace(/(\.c)?js$/, "$1ts");
    });

    yield {
      src,
      format: "esm",
      dest: "lib",
      inputs,
      pkgJSON,
    };
  }
}

type PackageInfo = {
  src: string;
  format: "cjs" | "esm" | "umd";
  dest: string;
  inputs: string[];
  name?: string;
  filename?: string;
  envName?: string;
  pkgJSON: any;
};

const libBundles: PackageInfo[] = Array.from(libBundlesIterator());

const dtsBundles = Array.from(
  packagesIterator(
    new Set([
      // CLIs
      "babel-cli",
      "babel-build-external-helpers",
      "babel-node",
      // This will be just JSON
      "babel-compat-data",
      "babel-helper-globals",
      // Not meant to be consumed manually
      "babel-runtime",
      "babel-runtime-corejs3",
      "babel-eslint-shared-fixtures",
      "babel-eslint-tests",
    ])
  )
);

const standaloneBundle: PackageInfo[] = [
  {
    src: "packages/babel-standalone",
    format: "umd" as const,
    name: "Babel",
    filename: "babel.js",
    dest: "",
    envName: "standalone",
    inputs: [getIndexFromPackage("packages/babel-standalone")],
    pkgJSON: JSON.parse(
      fs.readFileSync(
        new URL(`./packages/babel-standalone/package.json`, import.meta.url),
        "utf-8"
      )
    ),
  },
];

task("generate-helper-globals-data", () =>
  cachedGenerate("helper-globals-data", () =>
    generateFiles("@babel/helper-globals data", [
      () => generateHelperGlobalsData("browser-upper.json"),
      () => generateHelperGlobalsData("builtin-lower.json"),
      () => generateHelperGlobalsData("builtin-upper.json"),
    ])
  )
);

task("generate-type-helpers", () =>
  cachedGenerate("type-helpers", () =>
    generateFiles("@babel/types and @babel/traverse dynamic functions", [
      () => generateTypeHelpers("asserts"),
      () => generateTypeHelpers("builders", "lowercase.ts"),
      () => generateTypeHelpers("builders", "uppercase.ts"),
      () => generateTypeHelpers("builders"),
      () => generateTypeHelpers("constants"),
      () => generateTypeHelpers("validators"),
      () => generateTypeHelpers("ast-types"),
      () => generateTraverseHelpers("asserts", "path"),
      () => generateTraverseHelpers("validators", "path"),
      () => generateTraverseHelpers("visitor-types"),
    ])
  )
);

task("generate-runtime-helpers", () =>
  cachedGenerate("runtime-helpers", () =>
    generateFiles("@babel/helpers runtime helpers", [
      () =>
        generateHelpers(
          `./packages/babel-helpers/scripts/generate-helpers.ts`,
          `./packages/babel-helpers/src/`,
          "helpers-generated.ts",
          "@babel/helpers"
        ),
    ])
  )
);

task("generate-standalone", () =>
  cachedGenerate("standalone", generateStandalone, false)
);
task(
  "generate",
  parallel(
    "generate-type-helpers",
    "generate-runtime-helpers",
    "generate-helper-globals-data"
  )
);

task("materialize-babel-8-src", () =>
  applyBabelToGlob(globDefaultSources(), {
    plugins: [
      [
        babelPluginToggleBooleanFlag,
        { name: "process.env.BABEL_8_BREAKING", value: true },
      ],
      [
        babelPluginToggleBooleanFlag,
        { name: "USE_ESM", value: true },
        "USE_ESM",
      ],
      (api: any) => ({
        visitor: {
          SpreadElement: {
            exit(path: any) {
              const { argument } = path.node;
              if (api.types.isObjectExpression(argument)) {
                path.replaceWithMultiple(argument.properties);
              }
            },
          },
        },
      }),
    ],
    parserOpts: {
      plugins: ["typescript", "decorators", "decoratorAutoAccessors"],
    },
    generatorOpts: {
      shouldPrintComment: (comment: string) =>
        !comment.includes("@ts-ignore(Babel 7 vs Babel 8)"),
    },
  })
);

task("materialize-babel-8-tests", () =>
  applyBabelToGlob(
    fs.globSync(`${defaultPackagesGlob}/test/**/{*.js,*.cjs,*.mjs}`, {
      exclude: [
        `**/test/fixtures/**`,
        `**/test/regenerator-fixtures/**`,
        `**/test/tmp/**`,
        `**/test/node_modules/**`,
        `**/babel-parser/test/expressions/**`,
      ],
    }),
    {
      plugins: [
        ({ types: t }: typeof import("@babel/core")) => ({
          visitor: {
            CallExpression(path: NodePath<types.CallExpression>) {
              if (path.node.arguments.length < 2) return;
              if (!path.parentPath.isExpressionStatement()) return;

              let callee = path.get("callee");
              while (callee.isMemberExpression() || callee.isCallExpression()) {
                if (callee.isCallExpression()) {
                  callee = callee.get("callee");
                } else {
                  callee = callee.get("object");
                }
              }
              if (!callee.isIdentifier()) return;
              switch (callee.node.name) {
                case "itNoESM":
                case "itGteNoESM":
                case "itBabel7":
                case "itBabel7NoESM":
                case "itBabel7GteNoESM":
                case "describeBabel7":
                case "describeBabel7NoESM":
                  path.remove();
                  break;

                case "itESM":
                case "itBabel8":
                  callee.replaceWith(t.identifier("it"));
                  break;

                case "describeESM":
                case "describeBabel8":
                  callee.replaceWith(t.identifier("describe"));
                  break;
              }
            },
            Program: {
              exit(path: NodePath<types.Program>) {
                path.scope.crawl();

                for (const decl of path.get("body")) {
                  if (!decl.isImportDeclaration()) continue;
                  if (decl.node.source.value !== "$repo-utils") continue;

                  for (const spec of decl.get("specifiers")) {
                    if (
                      !path.scope.getBinding(spec.node.local.name)?.referenced
                    ) {
                      spec.remove();
                    }
                  }
                  if (decl.node.specifiers.length === 0) {
                    decl.remove();
                  }
                }
              },
            },
          },
        }),
      ],
    }
  )
);

task("build-rollup", () => buildRollup(libBundles));
task("rollup-babel-standalone", () => buildRollup(standaloneBundle, true));
task(
  "build-babel-standalone",
  series("generate-standalone", "rollup-babel-standalone")
);

task("bundle-babel-parser-dts", () => buildBabelParserDts());
task("bundle-babel-packages-dts", () => buildPackagesDts(dtsBundles));
task(
  "bundle-dts",
  parallel("bundle-babel-parser-dts", "bundle-babel-packages-dts")
);

task("build-babel", () => buildBabel(true, /* exclude */ libBundles));
task("build-bundles", parallel("build-rollup", "build-babel"));

task(
  "build",
  series(
    "build-bundles",
    "generate",
    // rebuild @babel/types and @babel/helpers since
    // type-helpers and generated helpers may be changed
    "build-bundles",
    "generate-standalone"
  )
);

task("default", series("build"));

// First build on worker processes for compilation speed
task("build-no-bundle", () => buildBabel(true));
// Incremental builds take place in main process
task("build-no-bundle-watch", () => buildBabel(false, [], true));

task("generate-tsconfig", async () => {
  await runNodeScript(["scripts/generators/tsconfig.ts"]);
  await runNodeScript(["scripts/generators/archived-libs-typings.ts"]);
});
task("tscheck", () => runNodeScript(["scripts/parallel-tsc/tsc.ts", "."]));
task("tscheck-babel-parser", () =>
  runNodeScript(["scripts/parallel-tsc/tsc.ts", "./packages/babel-parser"])
);

/**
 * The projects referenced, directly or not, by a TypeScript project
 */
function getProjectReferences(pkg: string, result = new Set<string>()) {
  if (result.has(pkg)) return result;
  result.add(pkg);
  const tsconfig = JSON.parse(
    // Skip the comment at the top of the generated tsconfig.json files
    fs.readFileSync(`${pkg}/tsconfig.json`, "utf8").replace(/^\/\*.*?\*\//s, "")
  );
  for (const reference of tsconfig.references ?? []) {
    getProjectReferences(path.posix.join(pkg, reference.path), result);
  }
  return result;
}

/**
 * The declarations that tsc emitted for the sources of a project. Its folder
 * in `dts` can also contain the declarations of sources that were removed, and
 * those emitted when all the projects are built together.
 */
function getDeclarations(project: string) {
  return cache
    .expandFiles([`dts/${project}/src`, `dts/${project}/scripts`])
    .filter(file => {
      // The declarations in the sources are copied
      if (fs.existsSync(file.slice("dts/".length))) return true;
      const match = /^dts\/(.*)\.d\.([cm]?ts)(?:\.map)?$/.exec(file);
      return match !== null && fs.existsSync(`${match[1]}.${match[2]}`);
    });
}

function getParserDtsKey() {
  const projects = Array.from(getProjectReferences("packages/babel-parser"));
  return cache.digest(
    "parser-dts",
    getToolchainDigest(),
    // Whether the sources are type checked
    String(bool(process.env.TSCHECK_EMIT_ONLY)),
    digestSources(projects),
    digestFiles([
      ...projects.map(project => `${project}/tsconfig.json`),
      "packages/babel-parser/typings/babel-parser.source.d.ts",
    ])
  );
}
// The parser typings, built from the declarations emitted by tsc.
task("build-babel-parser-dts", () =>
  cachedStep("parser-dts", getParserDtsKey, async () => {
    await runTask("tscheck-babel-parser");
    await runTask("bundle-babel-parser-dts");
    return [
      parserDts,
      // The outputs of tsc, so that it's still incremental after they are
      // restored from the cache.
      ...Array.from(getProjectReferences("packages/babel-parser")).flatMap(
        project => [
          ...getDeclarations(project),
          `${project}/tsconfig.tsbuildinfo`,
        ]
      ),
    ];
  })
);

const runtimePackages = [
  "packages/babel-runtime",
  "packages/babel-runtime-corejs3",
];
function buildRuntimeDist(bundled: boolean) {
  return cachedStep(
    "runtime-dist",
    () =>
      cache.digest(
        "runtime-dist",
        // Whether it runs the bundled packages or the compiled sources
        String(bundled),
        getToolchainDigest(),
        digestAllSources()
      ),
    async () => {
      await runNodeScript(
        ["scripts/build-dist.ts"],
        "packages/babel-plugin-transform-runtime"
      );
      return runtimePackages.flatMap(pkg => [
        `${pkg}/helpers`,
        `${pkg}/package.json`,
      ]);
    },
    { cleanDirs: runtimePackages.map(pkg => `${pkg}/helpers`), needsLib: true }
  );
}
task("build-plugin-transform-runtime-dist", () => buildRuntimeDist(false));
task("build-plugin-transform-runtime-dist-bundled", () =>
  buildRuntimeDist(true)
);

function getStandaloneKey() {
  return getRollupKey(standaloneBundle[0], true);
}

/**
 * Bundle @babel/standalone in another process, so that it doesn't compete for
 * the main thread with the other tasks.
 */
function bundleStandaloneInChildProcess() {
  // There is nothing to bundle when it can be restored from the cache
  if (cache.has(getRollupKind(standaloneBundle[0]), getStandaloneKey())) {
    return runTask("rollup-babel-standalone");
  }
  return runNodeScript(
    [process.argv[1], "rollup-babel-standalone"],
    undefined,
    // It's a single process, which only writes its outputs once it's done
    speculationAbort?.signal
  );
}

/**
 * The complete development build, including the parser typings and the
 * @babel/plugin-transform-runtime dist (and optionally `rollup-babel-standalone`).
 *
 * The generators need the compiled @babel/types and @babel/helpers, and they
 * write sources that are read by every other step. However, the generated
 * sources are checked in and they almost never change: the steps that only
 * read the sources are started immediately, and they run again in the rare
 * case that a generator changed something.
 */
function buildDev(standalone: boolean) {
  return () =>
    withSpeculativeSteps(async function () {
      // This generator only reads a configuration file
      await runTask("generate-standalone");
      const settleStandalone = standalone
        ? speculate(getStandaloneKey, bundleStandaloneInChildProcess)
        : async () => {};
      const settleParserDts = speculateTsc(getParserDtsKey, () =>
        runTask("build-babel-parser-dts")
      );

      await runTask("build-no-bundle");
      const settleRuntimeDist = speculate(digestAllSources, () =>
        runTask("build-plugin-transform-runtime-dist")
      );
      await runTask("generate");
      // rebuild @babel/types and @babel/helpers since
      // type-helpers and generated helpers may be changed
      await runTask("build-no-bundle");
      await Promise.all([
        settleRuntimeDist(),
        settleStandalone(),
        settleParserDts(),
      ]);
      cache.prune();
    });
}

task("build-dev", buildDev(false));
task("build-dev-standalone", buildDev(true));

/**
 * The complete build of the packages to publish, including the type
 * declarations. Like in the development build, the steps that only read the
 * sources are started before the generators run.
 */
task("build-publish", () =>
  withSpeculativeSteps(async () => {
    await runTask("generate-standalone");
    const settleStandalone = speculate(
      getStandaloneKey,
      bundleStandaloneInChildProcess
    );
    const settleTscheck = speculateTsc(digestAllSources, () =>
      runTask("generate-tsconfig").then(() => runTask("tscheck"))
    );

    await runTask("build-bundles");
    const settleRuntimeDist = speculate(digestAllSources, () =>
      runTask("build-plugin-transform-runtime-dist-bundled")
    );
    await runTask("generate");
    // rebuild @babel/types and @babel/helpers since
    // type-helpers and generated helpers may be changed
    await runTask("build-bundles");
    await Promise.all([
      settleRuntimeDist(),
      settleStandalone(),
      settleTscheck().then(() => runTask("bundle-dts")),
    ]);
    cache.prune();
  })
);

function watch() {
  watching = true;
  watchFiles(defaultSourcesGlob, () => runTask("build-no-bundle-watch"));
  watchFiles(babelStandalonePluginConfigGlob, () =>
    runTask("generate-standalone")
  );
  watchFiles(buildTypingsWatchGlob, () => runTask("generate-type-helpers"));
  watchFiles(["./packages/babel-helpers/src/helpers/*"], () =>
    runTask("generate-runtime-helpers")
  );
  watchFiles(["./packages/babel-parser/src/**/*.ts"], () =>
    runTask("bundle-babel-parser-dts")
  );
}

task(
  "watch",
  process.env.WATCH_SKIP_BUILD ? watch : series("build-dev", watch)
);

task("build-perf", function () {
  const pkgs = ["packages/babel-parser"].map(
    src =>
      ({
        src,
        format: "esm",
        dest: "lib",
        inputs: [getIndexFromPackage(src)],
      }) as PackageInfo
  );
  return buildRollup(pkgs);
});

task(
  "watch-perf",
  series("build-perf", function watchPerf() {
    if (!process.env.IS_PUBLISH) {
      throw new Error("This task must be run with `process.env.IS_PUBLISH`");
    }
    watching = true;
    watchFiles(defaultSourcesGlob, () => runTask("build-perf"));
  })
);

if (import.meta.main) {
  await main(process.argv.slice(2));
}
