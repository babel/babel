var _b = /*#__PURE__*/new WeakMap();
class Foo {
  constructor() {
    babelHelpers.classPrivateFieldInitSpec(this, _b, void 0);
  }
  test(o) {
    ((o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldGet2(_b, o))?.m)();
    ((o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldGet2(_b, o))?.m.n)();
    ((o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldGet2(_b, o).c)?.d)``;
  }
}
