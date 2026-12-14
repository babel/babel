console.log((_A => {
  "use strict";

  var _foo = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("foo");
  function _foo2() {}
  return _A = class A {
    method() {
      babelHelpers.classPrivateFieldLooseBase(this, _foo)[_foo]();
    }
  }, Object.defineProperty(_A, _foo, {
    value: _foo2
  }), _A;
})());
