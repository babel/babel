// Replaces a condition with its value in the package.json files of all the
// workspace projects, and updates the lockfile.
//
//   pnpm condition materialize <test> [--true|--false]
//
// The value comes from, in order: the --true or --false option, the
// environment variable with the same name as the condition, the default value
// in .pnpmfile.mjs.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { listWorkspaces, repoRoot } from "../utils/workspaces.ts";
import {
  assertKnownCondition,
  evaluateCondition,
  materializeManifest,
  type ConditionsConfig,
} from "./index.ts";

// A non-literal specifier, since .pnpmfile.mjs has no type declarations
const pnpmfile = new URL("../../.pnpmfile.mjs", import.meta.url).href;
const { conditions }: { conditions: ConditionsConfig } = await import(pnpmfile);

function materializeCommand(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { true: { type: "boolean" }, false: { type: "boolean" } },
  });
  if (positionals.length !== 1) {
    throw new Error(
      "Usage: pnpm condition materialize <test> [--true|--false]"
    );
  }
  if (values.true && values.false) {
    throw new Error("Cannot be both true and false");
  }
  const [test] = positionals;
  assertKnownCondition(conditions, test);
  const value = values.false
    ? false
    : values.true
      ? true
      : evaluateCondition(conditions, test);

  for (const { dir } of listWorkspaces()) {
    const file = path.join(dir, "package.json");
    const manifest = JSON.parse(readFileSync(file, "utf8"));
    if (
      materializeManifest(manifest, conditions, {
        fields: true,
        only: test,
        value,
      })
    ) {
      writeFileSync(file, JSON.stringify(manifest, null, 2) + "\n");
    }
  }

  // Update the lockfile
  execFileSync("pnpm", ["install"], {
    cwd: repoRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
}

const [command, ...argv] = process.argv.slice(2);
if (command !== "materialize") {
  console.error("Usage: pnpm condition materialize <test> [--true|--false]");
  process.exitCode = 1;
} else {
  materializeCommand(argv);
}
