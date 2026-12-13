let Foo = (() => {
  "use strict";

  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  babelHelpers.createClass(Foo, [{
    key: "test",
    value: function test(x) {
      return _foo._.call(Foo, x);
    }
  }]);
  var _foo = {
    _: function (x) {
      return x;
    }
  };
  return Foo;
})();
