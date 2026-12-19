let Foo = /*#__PURE__*/(() => {
  "use strict";

  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  babelHelpers.createClass(Foo, [{
    key: "test",
    value: function test(other) {
      return babelHelpers.checkInRHS(other) === Foo;
    }
  }]);
  function _get_foo(_this) {}
  return Foo;
})();
