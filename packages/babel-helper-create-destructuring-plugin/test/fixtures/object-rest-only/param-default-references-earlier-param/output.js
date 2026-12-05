const _excluded = ["a"];
function f(_ref, _ref2 = void 0) {
  let a = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let _ref3 = _ref2 === void 0 ? a : _ref2,
    b = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
}
function g(_ref4, _ref5) {
  var _a;
  let {
      a
    } = _ref4,
    r = babelHelpers.objectWithoutProperties(_ref4, _excluded);
  let {
      [_a = babelHelpers.toPropertyKey(a)]: b
    } = _ref5,
    s = babelHelpers.objectWithoutProperties(_ref5, [_a]);
}
