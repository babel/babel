import path from "node:path";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  buildProcessTests,
  buildParallelProcessTests,
} from "@babel/helper-transform-fixture-test-runner";

const binLoc = path.join(import.meta.dirname, "../../bin/babel-node.js");

export const runParallel = buildParallelProcessTests(
  "babel-node",
  buildProcessTests(
    new URL("../fixtures", import.meta.url),
    function (test, tmpDir) {
      test.binLoc = binLoc;
      test.opts.env = { ...test.opts.env, BABEL_DISABLE_CACHE: true };
      if (test.testName === "require") {
        writeFileSync(
          path.join(tmpDir, ".babelrc"),
          JSON.stringify({
            presets: [
              fileURLToPath(import.meta.resolve("@babel/preset-env")),
              [
                fileURLToPath(import.meta.resolve("@babel/preset-react")),
                { runtime: "classic" },
              ],
            ],
          }),
        );
      }
      if (!test.opts.inFiles["package.json"]) {
        test.opts.inFiles["package.json"] = `{ "type": "commonjs" }`;
        writeFileSync(
          path.join(tmpDir, "package.json"),
          `{ "type": "commonjs" }`,
        );
      }
    },
  ),
);
