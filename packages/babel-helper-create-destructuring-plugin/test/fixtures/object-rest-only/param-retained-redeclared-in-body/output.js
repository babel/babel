function f(_ref, read = () => value, value, _last = void 0) {
  let rest = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let last = _last === void 0 ? value : _last;
  return function (value) {
    var value;
    value = 2;
    return [read(), last];
  }(value);
}
function g(_ref2, read = () => value, value, last = 5) {
  let rest = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  var value;
  value = 2;
  return [read(), last];
}
