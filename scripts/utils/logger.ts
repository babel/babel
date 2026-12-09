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
 * stdout and stderr while it's shown.
 */
class StatusLine {
  static active = false;

  #text = "";
  #shown = false;
  #atLineStart = true;
  #stdoutWrite = process.stdout.write;
  #stderrWrite = process.stderr.write;

  constructor(text: string) {
    StatusLine.active = true;
    process.stdout.write = this.#wrap(process.stdout, this.#stdoutWrite);
    process.stderr.write = this.#wrap(process.stderr, this.#stderrWrite);
    this.update(text);
  }

  #wrap(stream: NodeJS.WriteStream, write: NodeJS.WriteStream["write"]): any {
    return (chunk: string | Uint8Array, ...args: any[]) => {
      this.#clear();
      const result = write.apply(stream, [chunk, ...args] as any);
      if (chunk.length > 0) {
        // Don't draw the status line in the middle of a line
        this.#atLineStart =
          typeof chunk === "string"
            ? chunk.endsWith("\n")
            : chunk[chunk.length - 1] === 10;
      }
      this.#draw();
      return result;
    };
  }

  #clear() {
    if (this.#shown) {
      this.#stdoutWrite.call(process.stdout, "\r\x1b[2K");
      this.#shown = false;
    }
  }

  #draw() {
    if (this.#atLineStart) {
      this.#stdoutWrite.call(process.stdout, this.#text);
      this.#shown = true;
    }
  }

  update(text: string) {
    // "[HH:MM:SS] " is 11 columns wide. The line must not wrap, or clearing it
    // would only clear its last row.
    const width = (process.stdout.columns || 80) - 12;
    if (text.length > width) text = text.slice(0, width - 1) + "…";
    this.#text = `${timestamp()} ${text}`;
    this.#clear();
    this.#draw();
  }

  end() {
    this.#clear();
    process.stdout.write = this.#stdoutWrite;
    process.stderr.write = this.#stderrWrite;
    StatusLine.active = false;
  }
}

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
  if (process.env.GITHUB_ACTIONS) {
    console.log(`::group::${title}`);
    try {
      return await fn();
    } finally {
      console.log("::endgroup::");
    }
  }
  if (!pipeChildOutput || StatusLine.active) return fn();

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
