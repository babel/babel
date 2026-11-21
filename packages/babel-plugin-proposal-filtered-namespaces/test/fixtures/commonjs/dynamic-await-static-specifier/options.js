// The `importInterop` function can only be called for static specifiers.
export default {
  plugins: [
    "proposal-filtered-namespaces",
    "transform-dynamic-import",
    ["transform-modules-commonjs", { importInterop: () => "none" }],
  ],
};
