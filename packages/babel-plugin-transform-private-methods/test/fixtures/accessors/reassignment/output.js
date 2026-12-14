var results = [];
var Foo = /*#__PURE__*/(() => {
  "use strict";

  var _Foo_brand = /*#__PURE__*/new WeakSet();
  class Foo {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _Foo_brand);
      this.self, results.push(2), babelHelpers.readOnlyError("#privateFieldValue");
    }
    get self() {
      results.push(1);
      return this;
    }
  }
  function _get_privateFieldValue(_this) {
    return 42;
  }
  return Foo;
})();
