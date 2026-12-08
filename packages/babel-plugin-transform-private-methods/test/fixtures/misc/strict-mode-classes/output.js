var _key, _Base;
var A = (() => {
  "use strict";

  var _A_brand = /*#__PURE__*/new WeakSet();
  _Base = Base;
  _key = key;
  var _Base2 = _Base;
  var _key2 = _key;
  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.classPrivateMethodInitSpec(_this, _A_brand);
    return _this;
  }
  babelHelpers.inherits(A, _Base2);
  babelHelpers.createClass(A, [{
    key: _key2,
    value: function () {
      return _staticMethod.call();
    }
  }, {
    key: "method",
    value: function method() {
      return babelHelpers.assertClassBrand(_A_brand, this, _method).call();
    }
  }]);
  function _method() {
    return this;
  }
  function _staticMethod() {
    return this;
  }
  babelHelpers.defineProperty(A, "field", function () {
    return this;
  }());
  return A;
})();
