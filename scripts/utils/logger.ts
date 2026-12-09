import { styleText } from "node:util";

function timestamp() {
  const time = new Date().toLocaleTimeString("en-US", { hour12: false });
  return `[${styleText("magenta", time)}]`;
}

/**
 * Logs a message to the console with a timestamp.
 * @param {string} msg - The message to log.
 * @param  {...any} args - Additional arguments to log.
 */
export function log(msg: string, ...args: any[]) {
  console.log(`${timestamp()} ${msg}`, ...args);
}

/**
 * Whether the output of child processes and workers must go through this
 * process, so that `logGroup` can keep its status line below it.
 */
export const pipeChildOutput = !!process.stdout.isTTY;

/**
 * The environment of a child process or worker whose output is piped to this
 * process: it would otherwise never use colors.
 */
export function pipedChildEnv() {
  return process.stdout.hasColors?.()
    ? { ...process.env, FORCE_COLOR: "1" }
    : process.env;
}

/**
 * A line kept at the bottom of the terminal, below everything written to
 * stdout and stderr while it's shown. The lines of concurrent groups are
 * stacked in the order they started.
 */
class StatusLine {
  static #lines: StatusLine[] = [];
  static #rows = 0;
  static #atLineStart = true;
  static #stdoutWrite = process.stdout.write;
  static #stderrWrite = process.stderr.write;

  static #wrap(stream: NodeJS.WriteStream, write: NodeJS.WriteStream["write"]) {
    return ((chunk: string | Uint8Array, ...args: any[]) => {
      StatusLine.#clear();
      const result = write.apply(stream, [chunk, ...args] as any);
      if (chunk.length > 0) {
        // Don't draw the status lines in the middle of a line
        StatusLine.#atLineStart =
          typeof chunk === "string"
            ? chunk.endsWith("\n")
            : chunk[chunk.length - 1] === 10;
      }
      StatusLine.#draw();
      return result;
    }) as NodeJS.WriteStream["write"];
  }

  static #clear() {
    if (StatusLine.#rows > 0) {
      // Go back to the first row, and clear everything below it
      const up = StatusLine.#rows > 1 ? `\x1b[${StatusLine.#rows - 1}A` : "";
      StatusLine.#stdoutWrite.call(process.stdout, `\r${up}\x1b[J`);
      StatusLine.#rows = 0;
    }
  }

  static #draw() {
    if (StatusLine.#atLineStart && StatusLine.#lines.length > 0) {
      StatusLine.#stdoutWrite.call(
        process.stdout,
        StatusLine.#lines.map(line => line.#text).join("\n")
      );
      StatusLine.#rows = StatusLine.#lines.length;
    }
  }

  #text = "";

  constructor(text: string) {
    if (StatusLine.#lines.length === 0) {
      StatusLine.#stdoutWrite = process.stdout.write;
      StatusLine.#stderrWrite = process.stderr.write;
      process.stdout.write = StatusLine.#wrap(
        process.stdout,
        StatusLine.#stdoutWrite
      );
      process.stderr.write = StatusLine.#wrap(
        process.stderr,
        StatusLine.#stderrWrite
      );
    }
    StatusLine.#lines.push(this);
    this.update(text);
  }

  update(text: string) {
    // "[HH:MM:SS] " is 11 columns wide. The line must not wrap, or clearing
    // the lines would miss some rows.
    const width = (process.stdout.columns || 80) - 12;
    if (text.length > width) text = text.slice(0, width - 1) + "…";
    this.#text = `${timestamp()} ${text}`;
    StatusLine.#clear();
    StatusLine.#draw();
  }

  end() {
    StatusLine.#clear();
    StatusLine.#lines.splice(StatusLine.#lines.indexOf(this), 1);
    if (StatusLine.#lines.length > 0) {
      StatusLine.#draw();
    } else {
      process.stdout.write = StatusLine.#stdoutWrite;
      process.stderr.write = StatusLine.#stderrWrite;
    }
  }
}

// GitHub Actions groups can't overlap
let githubGroupOpen = false;

/**
 * Runs `fn`, folding the logs it prints: into a collapsible group on GitHub
 * Actions, and on a terminal into a status line that `fn` updates through
 * `status` (it should then not log), replaced by the summary of its result
 * when done.
 */
export async function logGroup<T>(
  title: string,
  summary: (result: T) => string,
  fn: (status?: (msg: string) => void) => Promise<T>
): Promise<T> {
  if (process.env.GITHUB_ACTIONS && !githubGroupOpen) {
    githubGroupOpen = true;
    console.log(`::group::${title}`);
    try {
      return await fn();
    } finally {
      console.log("::endgroup::");
      githubGroupOpen = false;
    }
  }
  if (!pipeChildOutput) {
    log(title);
    return fn();
  }

  const start = performance.now();
  const statusLine = new StatusLine(`${title}...`);
  let result;
  try {
    result = await fn(msg => statusLine.update(`${title}: ${msg}`));
  } finally {
    statusLine.end();
  }
  const seconds = ((performance.now() - start) / 1000).toFixed(2);
  log(`${summary(result)} after ${styleText("magenta", `${seconds} s`)}`);
  return result;
}
