// @ts-check

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import TestRunner from "../utils/parser-test-runner.js";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const flowOptionsMapping = {
  esproposal_decorators: "decorators-legacy",
  types: "flowComments",
  intern_comments: false,
  // We don't support these
  components: false,
};

function getPlugins(test) {
  const flowOptions = { all: true };

  const plugins = [["flow", flowOptions], "flowComments", "jsx"];

  if (!test.options) return plugins;

  for (const [option, enabled] of Object.entries(test.options)) {
    if (!enabled) {
      const idx = plugins.indexOf(flowOptionsMapping[option]);
      if (idx !== -1) plugins.splice(idx, 1);
    } else if (option === "enums") {
      flowOptions.enums = true;
    } else if (!(option in flowOptionsMapping)) {
      throw new Error("Parser options not mapped " + option);
    } else if (flowOptionsMapping[option]) {
      plugins.push(flowOptionsMapping[option]);
    }
  }

  return plugins;
}

function readFileOrDefault(file, defaultContents) {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return defaultContents;
  }
}

function* loadTests(root) {
  for (const file of fs.readdirSync(root, { recursive: true })) {
    if (file.slice(-3) === ".js") {
      const noExt = path.join(root, file).slice(0, -3);

      yield {
        file,
        contents: fs.readFileSync(noExt + ".js", "utf8"),
        tree: JSON.parse(readFileOrDefault(noExt + ".tree.json", "{}")),
        options: JSON.parse(readFileOrDefault(noExt + ".options.json", "{}")),
      };
    }
  }
}

const runner = new TestRunner({
  testDir: path.join(dirname, "../../../build/flow/src/parser/test/flow"),
  allowlist: path.join(dirname, "allowlist.txt"),
  shouldUpdate: process.argv.includes("--update-allowlist"),

  *getTests() {
    for (const test of loadTests(this.testDir)) {
      const shouldSuccess =
        test.tree && (!test.tree.errors || !test.tree.errors.length);

      yield {
        contents: test.contents,
        fileName: test.file,
        id: test.file,
        expectedError: !shouldSuccess,
        plugins: getPlugins(test),
      };
    }
  },

  parse(test, parser) {
    try {
      parser(test.contents, {
        sourceType: "module",
        plugins: test.plugins,
      });
    } catch (e) {
      // lets retry in script mode
      if (!test.expectedError) {
        try {
          parser(test.contents, {
            sourceType: "script",
            plugins: test.plugins,
          });
          return;
        } catch {}
      }

      throw e;
    }
  },
});

runner.run().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
