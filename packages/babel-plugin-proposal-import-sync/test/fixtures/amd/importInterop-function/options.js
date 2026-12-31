export default {
  plugins: [
    "proposal-import-sync",
    [
      "transform-modules-amd",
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
