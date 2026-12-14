console.log(/*#__PURE__*/(() => {
  "use strict";

  var _foo = Symbol("foo");
  function _foo2() {}
  return class A {
    constructor() {
      Object.defineProperty(this, _foo, {
        value: _foo2
      });
    }
    method() {
      babelHelpers.classPrivateFieldLooseBase(this, _foo)[_foo]();
    }
  };
})());
