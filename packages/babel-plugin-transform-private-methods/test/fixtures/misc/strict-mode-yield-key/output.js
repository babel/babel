// The class and the private method cannot be moved into a strict arrow
// function, because of the yield expression.
function* gen() {
  var _yield;
  var _A_brand = /*#__PURE__*/new WeakSet();
  _yield = yield;
  class A {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _A_brand);
      babelHelpers.defineProperty(this, _yield, 1);
    }
  }
  function _method() {}
}
