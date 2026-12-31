export default {
  plugins: [
    "proposal-import-sync",
    [
      "transform-modules-commonjs",
      {
        importInterop: source =>
          source === "./no-interop.js"
            ? "none"
            : source === "./node.js"
              ? "node"
              : "babel",
      },
    ],
  ],
};
