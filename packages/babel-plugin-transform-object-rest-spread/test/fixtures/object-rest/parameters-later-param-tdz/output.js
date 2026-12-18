const _excluded = ["a"],
  _excluded2 = ["a"],
  _excluded3 = ["a"],
  _excluded4 = ["a"],
  _excluded5 = ["a"],
  _excluded6 = ["a"];
function f(_ref, _ref2) {
  let {
      a = b
    } = _ref,
    r = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let b = _ref2;
}
function g(_ref3, _b = void 0) {
  let {
      a = b
    } = _ref3,
    r = babelHelpers.objectWithoutProperties(_ref3, _excluded2);
  let b = _b === void 0 ? 1 : _b;
}
function h(_ref4, ..._ref5) {
  let {
      a = b
    } = _ref4,
    r = babelHelpers.objectWithoutProperties(_ref4, _excluded3);
  let b = _ref5;
}
function i(_ref6) {
  let [_ref7, _ref8] = _ref6,
    {
      a = b
    } = _ref7,
    r = babelHelpers.objectWithoutProperties(_ref7, _excluded4),
    b = _ref8;
}
function j(_ref9, _ref0, _ref1) {
  let r = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref9), _ref9)), []);
  let {
    a = b
  } = _ref0;
  let b = _ref1;
}

// Read by a closure, which may run before it is initialized
function k(_ref10, _ref11) {
  let {
      a = () => b
    } = _ref10,
    r = babelHelpers.objectWithoutProperties(_ref10, _excluded5);
  let b = _ref11;
}

// Bound before the pattern
function l(b, _ref12) {
  let [c, _ref13] = _ref12,
    {
      a = b + c
    } = _ref13,
    r = babelHelpers.objectWithoutProperties(_ref13, _excluded6);
}
