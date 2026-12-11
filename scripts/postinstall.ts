import { existsSync, copyFileSync } from "node:fs";
import { createRequire } from "node:module";
import isCI from "is-ci";
import husky from "husky";
import { runConstraints } from "./constraints/index.ts";

if (!isCI) {
  if (!existsSync(".husky/_/h")) {
    husky();
  }

  if (!existsSync(".vscode/settings.json")) {
    copyFileSync(".vscode/settings.example.json", ".vscode/settings.json");
  }
}

// Check the constraints after installing, as Yarn's enableConstraintsChecks did
const config = createRequire(import.meta.url)("../constraints.config.cjs");
if ((await runConstraints(config, false)) > 0) {
  console.error(
    '\nConstraint check failed; fix with "pnpm constraints --fix".'
  );
  process.exitCode = 1;
}
