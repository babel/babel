// block-scoping renames the class, which is then compiled in the strict
// arrow function.
var A = 1;
{
  var _A2 = /*#__PURE__*/(() => {
    "use strict";

    var _A_brand = /*#__PURE__*/new WeakSet();
    function A() {
      babelHelpers.classCallCheck(this, A);
      babelHelpers.classPrivateMethodInitSpec(this, _A_brand);
    }
    babelHelpers.createClass(A, [{
      key: "method",
      value: function method() {}
    }]);
    function _method() {}
    return A;
  })();
}
