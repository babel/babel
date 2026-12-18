const _excluded = ["r"],
  _excluded2 = ["r"];
var o = "outer";
function afterLowered(_ref, _r = void 0) {
  let b = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let r = _r === void 0 ? o : _r;
  return function () {
    {
      function o() {}
    }
    return [r, typeof o];
  }();
}
function inLoweredPattern(_ref2) {
  let {
      r = o
    } = _ref2,
    b = babelHelpers.objectWithoutProperties(_ref2, _excluded);
  return function () {
    {
      function o() {}
    }
    return [r, typeof o];
  }();
}
function notHoisted(_ref3) {
  let {
      r = () => o
    } = _ref3,
    b = babelHelpers.objectWithoutProperties(_ref3, _excluded2);
  {
    function* o() {}
  }
  return [r(), typeof o];
}
