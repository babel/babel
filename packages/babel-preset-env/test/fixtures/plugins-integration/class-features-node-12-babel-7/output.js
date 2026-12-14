class A {
  #x;
}
let B = /*#__PURE__*/(() => {
  "use strict";

  var _x = /*#__PURE__*/new WeakMap();
  var _B_brand = /*#__PURE__*/new WeakSet();
  class B {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _B_brand);
      babelHelpers.classPrivateFieldInitSpec(this, _x, void 0);
    }
  }
  function _y() {
    babelHelpers.classPrivateFieldGet2(_x, this);
  }
  return B;
})();
