var _key, _mixin;
_mixin = mixin(Base);
_key = key();
// The variables of a module are not global
let A = /*#__PURE__*/function () {
  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.defineProperty(_this, _key, 1);
    return _this;
  }
  babelHelpers.inherits(A, _mixin);
  return babelHelpers.createClass(A, [{
    key: "m",
    value: function m() {
      return _mixin.prototype.m.call(this);
    }
  }]);
}();
