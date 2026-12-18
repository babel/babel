const _excluded = ["a"];
function f(_ref, _ref2) {
  let _ref$a = _ref.a,
    a = _ref$a === void 0 ? babelHelpers.setFunctionName(() => x, "a") : _ref$a,
    rest = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let x = _ref2;
  return function (x) {
    var x = 2;
    return [a(), x, rest];
  }(x);
}
