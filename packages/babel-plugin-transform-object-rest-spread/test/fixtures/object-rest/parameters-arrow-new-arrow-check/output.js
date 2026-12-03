function outer() {
  return (_ref, _b = void 0, _c = void 0) => {
    let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
    let b = _b === void 0 ? g() : _b;
    let c = _c === void 0 ? a : _c;
    return this;
  };
}
