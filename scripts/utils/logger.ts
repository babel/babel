import { styleText } from "node:util";

/**
 * Logs a message to the console with a timestamp.
 * @param {string} msg - The message to log.
 * @param  {...any} args - Additional arguments to log.
 */
export function log(msg: string, ...args: any[]) {
  const time = new Date().toLocaleTimeString("en-US", { hour12: false });
  console.log(`[${styleText("magenta", time)}] ${msg}`, ...args);
}
