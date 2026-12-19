import { transformAsync } from "@babel/core";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { styleText } from "node:util";
import { log } from "./scripts/utils/logger.ts";

/**
 * @param quiet Don't log the file, when the caller reports the progress itself
 * @returns The compiled code, which is also written to `dest` unless it is empty
 */
export async function transform(
  src: string,
  dest: string,
  quiet = false
): Promise<string> {
  mkdirSync(path.dirname(dest), { recursive: true });
  if (!quiet) log(`Compiling '${styleText("cyan", src)}'...`);
  const content = readFileSync(src, { encoding: "utf8" });
  const { code } = (await transformAsync(content, {
    filename: src,
    caller: {
      // We have wrapped packages/babel-core/src/config/files/configuration.js with feature detection
      supportsDynamicImport: true,
      name: "babel-worker",
    },
  }))!;

  if (code) {
    writeFileSync(dest, code, "utf8");
  }
  return code ?? "";
}
