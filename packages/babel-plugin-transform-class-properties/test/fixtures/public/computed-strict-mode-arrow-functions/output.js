var _key, _ref, _ref2;
// The strict function is already compiled when the class is: the variables
// assigned in it are still read without a copy
let A = function () {
  "use strict";

  _ref2 = function () {
    return this;
  }();
  _key = key();
  _ref = function () {
    return this;
  }();
  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.defineProperty(_this, _key, 1);
    return _this;
  }
  babelHelpers.inherits(A, _ref2);
  babelHelpers.createClass(A, [{
    key: _ref,
    value: function () {}
  }]);
  return A;
}();
