var _x = /*#__PURE__*/new WeakMap();
let Foo = /*#__PURE__*/function () {
  "use strict";

  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
    babelHelpers.classPrivateFieldInitSpec(this, _x, void 0);
  }
  return babelHelpers.createClass(Foo, [{
    key: "test",
    value: function test(o) {
      if (((o !== null && o !== void 0 && babelHelpers.classPrivateFieldGet2(_x, o)))) {}
      return (o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldGet2(_x, o));
    }
  }]);
}();
