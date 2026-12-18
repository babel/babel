// import() has never validated what the `importInterop` function returns.
export default {
  plugins: [
    "transform-dynamic-import",
    [
      "transform-modules-commonjs",
      { importInterop: source => (source === "b" ? "none" : undefined) },
    ],
  ],
};
