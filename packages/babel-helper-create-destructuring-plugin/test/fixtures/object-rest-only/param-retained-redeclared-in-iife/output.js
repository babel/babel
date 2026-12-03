function f({
  x
}, _ref) {
  let y = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  return function* (x) {
    var x;
    return [x, y];
  }(x);
}
function g({
  x
}, _ref2) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  let b = arguments.length > 2 && arguments[2] !== undefined ? arguments[2] : w;
  return function (x) {
    var x;
    var w = "inner";
    return [x, r, b];
  }(x);
}
