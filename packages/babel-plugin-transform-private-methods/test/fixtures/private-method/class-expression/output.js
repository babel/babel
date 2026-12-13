console.log(/*#__PURE__*/(() => {
  "use strict";

  var _A_brand = /*#__PURE__*/new WeakSet();
  function _foo() {}
  return class A {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _A_brand);
    }
    method() {
      babelHelpers.assertClassBrand(_A_brand, this, _foo).call(this);
    }
  };
})());
