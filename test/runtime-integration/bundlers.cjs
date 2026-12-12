const cp = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

for (const absolute of [false, true]) {
  const output = absolute ? "output-absolute.js" : "output.js";
  const title = absolute ? "(absolute runtime)" : "";

  const webpack = absolute
    ? "webpack --config webpack.absolute.config.js"
    : "webpack";
  const rollup = absolute
    ? "rollup -c rollup.absolute.config.cjs"
    : "rollup -c rollup.config.cjs";

  // TODO: This never worked in any Babel version
  if (!absolute) {
    test(`Webpack 5 ${title}`, webpack, "webpack-5", output, true);
  }
  test(`Webpack 4 ${title}`, webpack, "webpack-4", output);
  test(`Webpack 3 ${title}`, webpack, "webpack-3", output);
  test(`Rollup 4 ${title}`, rollup, "rollup-4", output);
  test(`Rollup 3 ${title}`, rollup, "rollup-3", output);
  test(`Rollup 2 ${title}`, rollup, "rollup-2", output);
}

function test(name, command, directory, output, first) {
  const cwd = path.join(__dirname, directory);
  console.log(`Building with ${name}`);
  cp.execSync(command, {
    cwd,
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${path.join(cwd, "node_modules", ".bin")}${path.delimiter}${process.env.PATH}`,
    },
  });
  console.log(`Testing the ${name} bundle`);
  const out = cp.execSync(`node ${output}`, {
    cwd,
    encoding: "utf8",
  });

  const expectedPath = path.join(__dirname, "expected-bundler.txt");
  const expected = fs.readFileSync(expectedPath, "utf8");

  if (expected === out) {
    console.log("OK");
  } else if (first && process.env.OVERWRITE) {
    fs.writeFileSync(expectedPath, out);
    console.log("UPDATED");
  } else {
    console.error("FAILED\n");
    console.error(out);
    process.exitCode = 1;
  }
}
