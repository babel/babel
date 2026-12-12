const _excluded = ["b", "a"],
  _excluded2 = ["b", "a"],
  _excluded3 = ["b", "a"];
function f(_ref) {
  let {
      b = a,
      a
    } = _ref,
    r = babelHelpers.objectWithoutProperties(_ref, _excluded);
  return [b, a, r];
}
function g(..._ref2) {
  let {
      b = a,
      a
    } = _ref2,
    r = babelHelpers.objectWithoutProperties(_ref2, _excluded2);
  return [b, a, r];
}
function h(_ref3, _c = void 0, ..._ref4) {
  let s = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
  let c = _c === void 0 ? s : _c;
  let {
      b = a,
      a
    } = _ref4,
    r = babelHelpers.objectWithoutProperties(_ref4, _excluded3);
  return [s, c, b, a, r];
}
