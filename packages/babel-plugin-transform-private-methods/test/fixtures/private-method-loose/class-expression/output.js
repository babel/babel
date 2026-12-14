console.log(/*#__PURE__*/(() => {
  "use strict";

  var _foo = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("foo");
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
