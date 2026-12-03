function generator(x, y = r => x, _ref) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  return function* (x) {
    var x;
    x = 9;
    yield [y(), x, r];
  }(x);
}
function conflicting(x, y = () => x, _ref2, _s = void 0) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  let s = _s === void 0 ? r : _s;
  var x;
  x = 9;
  return [y(), x, s];
}
function notReferences(x, y = r => ({
  r: x
}).r, _ref3) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
  return [y(), r];
}
