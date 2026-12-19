import * as babel from "@babel/core";
import fs from "node:fs";

import transformTypeofSymbol from "../lib/index.js";

const readFile = path =>
  new Promise((resolve, reject) =>
    fs.readFile(path, "utf8", (err, contents) => {
      if (err) reject(err);
      else resolve(contents);
    }),
  );

describe("@babel/plugin-transform-typeof-symbol", () => {
  test.each`
    runtime                     | type
    ${"@babel/runtime"}         | ${"esm"}
    ${"@babel/runtime"}         | ${"cjs"}
    ${"@babel/runtime-corejs3"} | ${"esm"}
    ${"@babel/runtime-corejs3"} | ${"cjs"}
  `(
    "shouldn't transpile the $type $runtime helper",
    async ({ type, runtime }) => {
      // The "node" export condition comes before "import", so resolving
      // `${runtime}/helpers/typeof` would always give the CJS helper.
      const src = await readFile(
        new URL(
          type === "esm" ? "helpers/esm/typeof.js" : "helpers/typeof.js",
          import.meta.resolve(`${runtime}/package.json`),
        ),
      );

      const ast = babel.parseSync(src, {
        configFile: false,
        sourceType: type === "esm" ? "module" : "script",
      });

      const withPlugin = babel.transformFromAstSync(ast, src, {
        configFile: false,
        plugins: [transformTypeofSymbol],
      });
      const withoutPlugin = babel.transformFromAstSync(ast, src, {
        configFile: false,
      });

      expect(withPlugin.code).toBe(withoutPlugin.code);
    },
  );
});
