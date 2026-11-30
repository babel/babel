function f(a, b) {
  a === null || a === void 0 || (a.b = 1);
  a === null || a === void 0 || (a.b.c += 2);
  a === null || a === void 0 ? (3, babelHelpers.nullishReceiverError()) : a.b = 3;
  a === null || a === void 0 ? babelHelpers.nullishReceiverError() : a.b ??= 4;
  if (a !== null && a !== void 0 && (a.b = 5)) {}
  b = a === null || a === void 0 ? void 0 : a.b = 6;
}
