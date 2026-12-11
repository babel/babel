// Like for static imports, what the `importInterop` function returns is
// validated.
export default {
  plugins: [
    "proposal-import-sync",
    ["transform-modules-commonjs", { importInterop: () => "invalid" }],
  ],
  throws:
    '.importInterop must be one of "none", "babel", "node", or a function returning one of those values (received invalid).',
};
