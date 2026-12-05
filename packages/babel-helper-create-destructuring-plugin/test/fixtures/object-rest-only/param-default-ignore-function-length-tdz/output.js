function f(a = b, _ref, b) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  if (b === void 0) {
    b = g();
  }
  return [a, b, r];
}
