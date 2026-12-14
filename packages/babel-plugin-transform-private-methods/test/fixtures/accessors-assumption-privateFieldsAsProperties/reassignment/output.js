var counter = 0;
var Foo = /*#__PURE__*/(() => {
  "use strict";

  var _privateFieldValue = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("privateFieldValue");
  class Foo {
    constructor() {
      Object.defineProperty(this, _privateFieldValue, {
        get: _get_privateFieldValue,
        set: void 0
      });
      babelHelpers.classPrivateFieldLooseBase(this, _privateFieldValue)[_privateFieldValue] = ++counter;
    }
  }
  function _get_privateFieldValue() {
    return 42;
  }
  return Foo;
})();
