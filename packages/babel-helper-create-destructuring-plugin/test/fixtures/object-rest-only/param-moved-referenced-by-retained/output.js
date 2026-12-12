const _excluded = ["a"],
  _excluded2 = ["a"],
  _excluded3 = ["a"],
  _excluded4 = ["a"];
function earlier(_y = void 0, _ref, _ref2) {
  let y = _y === void 0 ? babelHelpers.setFunctionName(() => b, "y") : _y;
  let {
      a = b
    } = _ref,
    r = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let b = _ref2;
  return function* () {
    yield [y(), a, r];
  }();
}
function later(_ref3, _ref4, _c = void 0) {
  let {
      a = b
    } = _ref3,
    r = babelHelpers.objectWithoutProperties(_ref3, _excluded2);
  let b = _ref4;
  let c = _c === void 0 ? babelHelpers.setFunctionName(() => b, "c") : _c;
  return function* () {
    b = 4;
    yield c();
  }();
}
function defaulted(_y2 = void 0, _ref5, _b = void 0) {
  let y = _y2 === void 0 ? babelHelpers.setFunctionName(() => b, "y") : _y2;
  let r = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref5), _ref5)), []);
  let b = _b === void 0 ? r : _b;
  return y();
}
function afterConflict(_ref6, _c2 = void 0, _ref7) {
  let {
      a = b
    } = _ref6,
    r = babelHelpers.objectWithoutProperties(_ref6, _excluded3);
  let c = _c2 === void 0 ? r : _c2;
  let b = _ref7;
  return a;
}
function restAfterConflict(_ref8, _c3 = void 0, ..._ref9) {
  let {
      a = b
    } = _ref8,
    r = babelHelpers.objectWithoutProperties(_ref8, _excluded4);
  let c = _c3 === void 0 ? r : _c3;
  let b = _ref9;
  return [a, b];
}
