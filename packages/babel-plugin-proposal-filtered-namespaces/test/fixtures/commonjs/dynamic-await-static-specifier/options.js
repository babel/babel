// The `importInterop` function can only be called for static specifiers.
export default {
  plugins: [
    "proposal-filtered-namespaces",
    "proposal-import-sync",
    "transform-dynamic-import",
    ["transform-modules-commonjs", { importInterop: () => "none" }],
  ],
};
