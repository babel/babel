import { createRequire } from "node:module";
import path from "node:path";
import { writeFileSync } from "node:fs";
import {
  buildProcessTests,
  buildParallelProcessTests,
} from "@babel/helper-transform-fixture-test-runner";

const require = createRequire(import.meta.url);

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
              require.resolve("@babel/preset-env"),
              [require.resolve("@babel/preset-react"), { runtime: "classic" }],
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
