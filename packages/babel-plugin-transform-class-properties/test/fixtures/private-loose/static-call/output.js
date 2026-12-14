var Foo = (() => {
  "use strict";

  var _foo = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("foo");
  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  babelHelpers.createClass(Foo, [{
    key: "test",
    value: function test(x) {
      return babelHelpers.classPrivateFieldLooseBase(Foo, _foo)[_foo](x);
    }
  }]);
  Object.defineProperty(Foo, _foo, {
    writable: true,
    value: function (x) {
      return x;
    }
  });
  return Foo;
})();
