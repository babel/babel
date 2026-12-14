// The heritage of a class compiled in the strict arrow function is compiled
// once, in its new position.
let A = /*#__PURE__*/(() => {
  "use strict";

  var _A_brand = /*#__PURE__*/new WeakSet();
  var _ref = /*#__PURE__*/function () {
    function _ref() {
      babelHelpers.classCallCheck(this, _ref);
    }
    return babelHelpers.createClass(_ref, [{
      key: "t",
      value: function t() {
        return 1;
      }
    }]);
  }();
  function A(...args) {
    var _this;
    babelHelpers.classCallCheck(this, A);
    _this = babelHelpers.callSuper(this, A, [...args]);
    babelHelpers.classPrivateMethodInitSpec(_this, _A_brand);
    return _this;
  }
  babelHelpers.inherits(A, _ref);
  babelHelpers.createClass(A, [{
    key: "u",
    value: function u() {
      return babelHelpers.assertClassBrand(_A_brand, this, _method).call(this) + this.t();
    }
  }]);
  function _method() {
    return 2;
  }
  return A;
})();
expect(new A().u()).toBe(3);
var object = {
  a: {
    B: A
  }
};
let B = (_object$a => {
  "use strict";

  var _B_brand = /*#__PURE__*/new WeakSet();
  let B = /*#__PURE__*/function (_object$a$B) {
    function B(...args) {
      var _this2;
      babelHelpers.classCallCheck(this, B);
      _this2 = babelHelpers.callSuper(this, B, [...args]);
      babelHelpers.classPrivateMethodInitSpec(_this2, _B_brand);
      return _this2;
    }
    babelHelpers.inherits(B, _object$a$B);
    return babelHelpers.createClass(B, [{
      key: "v",
      value: function v() {
        return babelHelpers.assertClassBrand(_B_brand, this, _method2).call(this) + this.u();
      }
    }]);
  }((_object$a = object.a) === null || _object$a === void 0 ? void 0 : _object$a.B);
  function _method2() {
    return 3;
  }
  return B;
})();
expect(new B().v()).toBe(6);
