var _key, _ref, _key2;
var A = (() => {
  "use strict";

  _ref = function () {
    return this;
  }();
  _key = key();
  var _ref2 = _ref;
  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.defineProperty(_this, _key, 1);
    return _this;
  }
  babelHelpers.inherits(A, _ref2);
  babelHelpers.createClass(A);
  return A;
})(); // Constant keys stay in the class, and so does the heritage
var B = /*#__PURE__*/function (_ref3) {
  "use strict";

  function B(...args) {
    var _this2;
    babelHelpers.classCallCheck(this, B);
    _this2 = babelHelpers.callSuper(this, B, [...args]);
    babelHelpers.defineProperty(_this2, "key", 1);
    return _this2;
  }
  babelHelpers.inherits(B, _ref3);
  return babelHelpers.createClass(B);
}(function () {
  return this;
}()); // A heritage that stays in the class is strict there
_key2 = key();
var C = /*#__PURE__*/function (_ref4) {
  "use strict";

  function C(...args) {
    var _this3;
    babelHelpers.classCallCheck(this, C);
    _this3 = babelHelpers.callSuper(this, C, [...args]);
    babelHelpers.defineProperty(_this3, _key2, 1);
    return _this3;
  }
  babelHelpers.inherits(C, _ref4);
  return babelHelpers.createClass(C);
}(function () {
  this.y = 2;
});
