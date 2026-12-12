import { styleText, stripVTControlCharacters } from "node:util";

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
 * stdout and stderr (when it's the terminal too) while it's shown. The lines
 * of concurrent groups are stacked in the order they started.
 */
class StatusLine {
  static #lines: StatusLine[] = [];
  // The widths of the lines on the terminal, without the escape sequences
  static #drawnWidths: number[] = [];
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
    if (StatusLine.#drawnWidths.length > 0) {
      // A terminal that has been narrowed since the lines were drawn wraps
      // them over more rows
      const columns = process.stdout.columns || 80;
      let rows = 0;
      for (const width of StatusLine.#drawnWidths) {
        rows += Math.max(1, Math.ceil(width / columns));
      }
      // Go back to the first row, and clear everything below it
      const up = rows > 1 ? `\x1b[${rows - 1}A` : "";
      StatusLine.#stdoutWrite.call(process.stdout, `\r${up}\x1b[J`);
      StatusLine.#drawnWidths = [];
    }
  }

  static #draw() {
    if (StatusLine.#atLineStart && StatusLine.#lines.length > 0) {
      // "[HH:MM:SS] " is 11 columns wide. Fit the lines to the current width,
      // leaving the last column empty, so that they don't wrap.
      const width = Math.max(1, (process.stdout.columns || 80) - 12);
      const texts = StatusLine.#lines.map(line => {
        let msg = line.#message;
        if (msg.length > width) msg = msg.slice(0, width - 1) + "…";
        return `${line.#time} ${msg}`;
      });
      StatusLine.#stdoutWrite.call(process.stdout, texts.join("\n"));
      StatusLine.#drawnWidths = texts.map(
        text => stripVTControlCharacters(text).length
      );
    }
  }

  static #redraw() {
    StatusLine.#clear();
    StatusLine.#draw();
  }

  #time = "";
  #message = "";

  constructor(message: string) {
    if (StatusLine.#lines.length === 0) {
      StatusLine.#stdoutWrite = process.stdout.write;
      StatusLine.#stderrWrite = process.stderr.write;
      process.stdout.write = StatusLine.#wrap(
        process.stdout,
        StatusLine.#stdoutWrite
      );
      // Redirected stderr doesn't move the cursor
      if (process.stderr.isTTY) {
        process.stderr.write = StatusLine.#wrap(
          process.stderr,
          StatusLine.#stderrWrite
        );
      }
      process.stdout.on("resize", StatusLine.#redraw);
    }
    StatusLine.#lines.push(this);
    this.update(message);
  }

  update(message: string) {
    this.#time = timestamp();
    this.#message = message;
    StatusLine.#redraw();
  }

  end() {
    StatusLine.#clear();
    StatusLine.#lines.splice(StatusLine.#lines.indexOf(this), 1);
    if (StatusLine.#lines.length > 0) {
      StatusLine.#draw();
    } else {
      if (!StatusLine.#atLineStart) {
        // Finish the partial line, as writes are no longer tracked
        StatusLine.#stdoutWrite.call(process.stdout, "\n");
        StatusLine.#atLineStart = true;
      }
      process.stdout.off("resize", StatusLine.#redraw);
      process.stdout.write = StatusLine.#stdoutWrite;
      if (process.stderr.isTTY) process.stderr.write = StatusLine.#stderrWrite;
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
