export default {
  plugins: [
    "proposal-import-sync",
    [
      "transform-modules-umd",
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
