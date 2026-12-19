const commonjs = require("@rollup/plugin-commonjs");
const { nodeResolve } = require("@rollup/plugin-node-resolve");
const path = require("node:path");

module.exports = {
  input: path.resolve(__dirname, "../src/absolute/main-esm.mjs"),
  plugins: [commonjs(), nodeResolve()],

  output: {
    file: path.resolve(__dirname, "output-absolute.js"),
    format: "cjs",
  },
};
