const _excluded = ["length"];
function f(_ref, _b = void 0, ..._ref2) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let b = _b === void 0 ? a : _b;
  let [_ref3] = _ref2,
    c = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
}
function g(_ref4, _b2 = void 0, ..._ref5) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref4), _ref4)), []);
  let b = _b2 === void 0 ? a : _b2;
  let {
      length
    } = _ref5,
    d = babelHelpers.objectWithoutProperties(_ref5, _excluded);
}
const h = (_ref6, _b3 = void 0, ...rest) => {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref6), _ref6)), []);
  let b = _b3 === void 0 ? a : _b3;
  return this;
};
function i(_ref7, _b4 = void 0, ...rest) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref7), _ref7)), []);
  let b = _b4 === void 0 ? a : _b4;
  return rest[0] + rest.length;
}
