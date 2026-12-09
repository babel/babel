/**
 * A minimal task runner for the build scripts: named tasks, composed with
 * `series` and `parallel`, and run from the command line or when watched
 * files change.
 */
import path from "node:path";
import { styleText } from "node:util";
import { watch as chokidarWatch, type FSWatcher } from "chokidar";
import { log } from "./logger.ts";

type TaskFunction = () => unknown;

const tasks = new Map<string, TaskFunction>();

function formatDuration(start: number) {
  const ms = performance.now() - start;
  return styleText(
    "magenta",
    ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`
  );
}

/**
 * Registers a task. Its function is wrapped so that it logs when the task
 * starts, finishes or fails.
 */
export function task(name: string, fn: TaskFunction) {
  if (tasks.has(name)) throw new Error(`Task '${name}' is already defined`);
  tasks.set(name, async () => {
    const label = `'${styleText("cyan", name)}'`;
    log(`Starting ${label}...`);
    const start = performance.now();
    try {
      await fn();
    } catch (error) {
      log(
        `${label} ${styleText("red", "errored")} after ${formatDuration(start)}`
      );
      throw error;
    }
    log(`Finished ${label} after ${formatDuration(start)}`);
  });
}

function resolve(step: string | TaskFunction): TaskFunction {
  if (typeof step === "function") return step;
  const fn = tasks.get(step);
  if (!fn) throw new Error(`Task '${step}' is not defined`);
  return fn;
}

/**
 * Runs a registered task.
 */
export async function runTask(name: string) {
  await resolve(name)();
}

/**
 * Composes steps that run one after another. Names are resolved when the
 * composed task runs, so they can refer to tasks defined later.
 */
export function series(...steps: (string | TaskFunction)[]) {
  return async () => {
    for (const step of steps) await resolve(step)();
  };
}

/**
 * Composes steps that run concurrently. It fails as soon as one of them
 * fails, without waiting for the others: like with gulp, the caller is expected
 * to exit.
 */
export function parallel(...steps: (string | TaskFunction)[]) {
  return async () => {
    await Promise.all(steps.map(step => resolve(step)()));
  };
}

const watchers = new Set<FSWatcher>();

/**
 * Runs a task when a file matching the globs is added, changed or removed,
 * including in folders created after `watch` is called. Changes are debounced,
 * and those that happen while the task is running queue a single new run, like
 * gulp.watch.
 */
export function watch(globs: string | string[], fn: TaskFunction) {
  const patterns = (Array.isArray(globs) ? globs : [globs]).map(glob =>
    glob.replace(/^(!?)\.\//, "$1")
  );
  const include = patterns.filter(p => !p.startsWith("!"));
  const exclude = patterns.filter(p => p.startsWith("!")).map(p => p.slice(1));
  const matches = (file: string) =>
    include.some(p => path.matchesGlob(file, p)) &&
    !exclude.some(p => path.matchesGlob(file, p));
  // Whether a folder can contain matching files: each of its segments matches
  // the pattern's, up to its first `**`.
  const mayContainMatches = (dir: string) =>
    include.some(pattern => {
      const segments = pattern.split("/");
      const globstar = segments.indexOf("**");
      const depth = globstar === -1 ? segments.length - 1 : globstar;
      const parts = dir === "." ? [] : dir.split("/");
      return (
        (parts.length <= depth || globstar !== -1) &&
        parts
          .slice(0, depth)
          .every((part, i) => path.matchesGlob(part, segments[i]))
      );
    });

  let timer: NodeJS.Timeout | undefined;
  let running = false;
  let queued = false;
  async function run() {
    if (running) {
      queued = true;
      return;
    }
    running = true;
    try {
      await fn();
    } catch (error) {
      // Keep watching: the next change may fix it
      console.error(error);
    }
    running = false;
    if (queued) {
      queued = false;
      void run();
    }
  }
  function onChange(file: string) {
    if (!matches(file)) return;
    clearTimeout(timer);
    timer = setTimeout(() => void run(), 200);
  }

  const relative = (file: string) =>
    (path.relative(".", file) || ".").replaceAll("\\", "/");
  const watcher = chokidarWatch(".", {
    // Watch each folder that isn't ignored, rather than the whole repository
    // recursively (the default on macOS and Windows), which reports every write
    // to node_modules and lib.
    backend: "native",
    ignoreInitial: true,
    ignored: (file, stats) =>
      stats?.isDirectory()
        ? !mayContainMatches(relative(file))
        : stats?.isFile() === true && !matches(relative(file)),
  });
  watcher.on("all", (_, file) => onChange(relative(file)));
  watchers.add(watcher);
}

/**
 * Runs the tasks named on the command line, one after another. Without a
 * name, lists the tasks.
 */
export async function main(names: string[]) {
  if (names.length === 0 || names.includes("--tasks")) {
    console.log(Array.from(tasks.keys()).sort().join("\n"));
    return;
  }
  const unknown = names.filter(name => !tasks.has(name));
  if (unknown.length > 0) {
    console.error(
      `Unknown task: ${unknown.join(", ")}. Run without arguments to list the tasks.`
    );
    process.exitCode = 1;
    return;
  }
  try {
    for (const name of names) await runTask(name);
  } catch (error) {
    console.error(error);
    for (const watcher of watchers) void watcher.close();
    // Like gulp, don't wait for the steps that are still running
    // eslint-disable-next-line n/no-process-exit
    process.exit(1);
  }
}
