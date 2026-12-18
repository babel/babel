function f(_ref, _ref2, _b = void 0) {
  try {
    let {
      a
    } = _ref;
    let v = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
    let b = _b === void 0 ? w : _b;
    return async function () {
      var w = 1;
      return [a, v, b];
    }();
  } catch (e) {
    return Promise.reject(e);
  }
}
