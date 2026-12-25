var _key, _mixin;
_mixin = mixin(Base);
_key = key();
// The other scripts can reassign the global variable of the heritage, so the
// methods read a copy of it
let A = /*#__PURE__*/function (_mixin2) {
  "use strict";

  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.defineProperty(_this, _key, 1);
    return _this;
  }
  babelHelpers.inherits(A, _mixin2);
  return babelHelpers.createClass(A, [{
    key: "m",
    value: function m() {
      return _mixin2.prototype.m.call(this);
    }
  }]);
}(_mixin); // The variable of a function is not global
function f() {
  var _key2, _mixin3;
  _mixin3 = mixin(Base);
  _key2 = key();
  let B = /*#__PURE__*/function () {
    "use strict";

    function B(...args) {
      var _this2;
      babelHelpers.classCallCheck(this, B);
      _this2 = babelHelpers.callSuper(this, B, [...args]);
      babelHelpers.defineProperty(_this2, _key2, 1);
      return _this2;
    }
    babelHelpers.inherits(B, _mixin3);
    return babelHelpers.createClass(B, [{
      key: "m",
      value: function m() {
        return _mixin3.prototype.m.call(this);
      }
    }]);
  }();
}

// The variable of a top-level block is global too
{
  var _key3, _mixin4;
  _mixin4 = mixin(Base);
  _key3 = key();
  let C = /*#__PURE__*/function (_mixin5) {
    "use strict";

    function C(...args) {
      var _this3;
      babelHelpers.classCallCheck(this, C);
      _this3 = babelHelpers.callSuper(this, C, [...args]);
      babelHelpers.defineProperty(_this3, _key3, 1);
      return _this3;
    }
    babelHelpers.inherits(C, _mixin5);
    return babelHelpers.createClass(C, [{
      key: "m",
      value: function m() {
        return _mixin5.prototype.m.call(this);
      }
    }]);
  }(_mixin4);
}
