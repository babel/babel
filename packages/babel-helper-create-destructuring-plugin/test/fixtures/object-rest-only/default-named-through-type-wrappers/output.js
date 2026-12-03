function f(_ref, _C = void 0) {
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let C = _C === void 0 ? {
    C: class {
      static saved = this.name;
    }
  }.C : _C;
  return C.saved;
}
const _ref2 = {},
  {
    h = function () {}
  } = _ref2,
  rest = babelHelpers.objectWithoutProperties(_ref2, ["h"]);
