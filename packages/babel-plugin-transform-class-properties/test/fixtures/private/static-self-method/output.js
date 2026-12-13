var f = /*#__PURE__*/(_Foo => {
  "use strict";

  function _bar() {
    return _Foo;
  }
  function _method() {
    return function inner() {
      return _Foo;
    };
  }
  function _method_shadowed() {
    new _Foo();
    return function inner() {
      var Foo = 3;
      return Foo;
    };
  }
  return _Foo = class Foo {};
})();
