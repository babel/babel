var _key;
_key = key();
// Babel assumes that builtins are not modified: the heritage is not memoised,
// so that its class is still wrapped
var A = /*#__PURE__*/function (_HTMLElement) {
  "use strict";

  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.defineProperty(_this, _key, 1);
    return _this;
  }
  babelHelpers.inherits(A, _HTMLElement);
  return babelHelpers.createClass(A);
}(/*#__PURE__*/babelHelpers.wrapNativeSuper(HTMLElement));
