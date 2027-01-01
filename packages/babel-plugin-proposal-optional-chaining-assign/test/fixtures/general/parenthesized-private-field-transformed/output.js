var _x = /*#__PURE__*/new WeakMap();
class A {
  constructor() {
    babelHelpers.classPrivateFieldInitSpec(this, _x, void 0);
  }
  method(obj) {
    obj === null || obj === void 0 ? (1, babelHelpers.nullishReceiverError()) : babelHelpers.classPrivateFieldSet2(_x, obj, 1);
    obj === null || obj === void 0 ? babelHelpers.nullishReceiverError() : babelHelpers.classPrivateFieldSet2(_x, obj, babelHelpers.classPrivateFieldGet2(_x, obj) + 2);
    obj === null || obj === void 0 ? babelHelpers.nullishReceiverError() : babelHelpers.classPrivateFieldGet2(_x, obj).y ??= 3;
  }
}
