function test(a, c) {
  (a === null || a === void 0 || a.b) as any;
  (a !== null && a !== void 0 && a.b)!, c;
  (a === null || a === void 0 || a.b()) satisfies unknown;
}
