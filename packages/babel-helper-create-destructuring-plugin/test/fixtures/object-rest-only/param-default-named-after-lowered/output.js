function f(_ref, _C = void 0) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let C = _C === void 0 ? {
    C: class {
      static saved = this.name;
    }
  }.C : _C;
  return C.saved;
}
function g(_ref2, h = function () {}, a = () => {}) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  return [h.name, a.name];
}
