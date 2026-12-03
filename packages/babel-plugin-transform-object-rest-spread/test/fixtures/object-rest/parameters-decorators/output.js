class A {
  m(@dec
  _ref, @dec2
  b) {
    let r = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  }
  n(@dec
  _ref2 = void 0, @dec2
  _b = void 0) {
    let _ref3 = _ref2 === void 0 ? {} : _ref2,
      r = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
    let b = _b === void 0 ? babelHelpers.setFunctionName(() => r, "b") : _b;
  }
}
