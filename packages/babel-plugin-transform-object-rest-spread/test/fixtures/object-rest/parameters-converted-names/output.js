function f() {
  let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : babelHelpers.setFunctionName(() => b, "a");
  let [b, _ref] = arguments.length > 1 ? arguments[1] : undefined,
    c = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  return function* () {}();
}
function g(_ref2) {
  let [a, _ref3] = _ref2,
    b = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
  let c = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : babelHelpers.setFunctionName(() => a, "c");
  return function* () {}();
}
function h() {
  let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : babelHelpers.setFunctionName(() => b, "a");
  let [b, _ref4] = arguments.length > 1 ? arguments[1] : undefined,
    c = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref4), _ref4)), []);
}
