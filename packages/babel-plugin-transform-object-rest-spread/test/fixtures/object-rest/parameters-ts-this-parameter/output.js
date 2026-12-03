function f(this: Foo, _ref, _b = void 0, ...rest) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let b = _b === void 0 ? a : _b;
  return rest[0];
}
