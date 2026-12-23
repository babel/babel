import {
  buildProcessTests,
  buildParallelProcessTests,
} from "@babel/helper-transform-fixture-test-runner";
import path from "node:path";

export const runParallel = buildParallelProcessTests(
  "babel-build-external-helpers",
  buildProcessTests(new URL("../fixtures", import.meta.url), function (test) {
    test.binLoc = path.join(import.meta.dirname, "../../lib", test.suiteName);
  }),
);
