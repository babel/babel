let Foo = /*#__PURE__*/(() => {
  "use strict";

  var _Foo_brand = /*#__PURE__*/new WeakSet();
  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
    babelHelpers.classPrivateMethodInitSpec(this, _Foo_brand);
  }
  babelHelpers.createClass(Foo, [{
    key: "test",
    value: function test(other) {
      return _Foo_brand.has(babelHelpers.checkInRHS(other));
    }
  }]);
  function _get_foo(_this) {}
  return Foo;
})();
