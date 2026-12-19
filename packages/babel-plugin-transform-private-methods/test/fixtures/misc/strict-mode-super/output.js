// The class is not moved into a strict arrow function, because of the super
// of the enclosing method.
var object = {
  __proto__: {
    key: "a"
  },
  method() {
    let _super$key;
    var _A_brand = /*#__PURE__*/new WeakSet();
    _super$key = super.key;
    class A {
      constructor() {
        babelHelpers.classPrivateMethodInitSpec(this, _A_brand);
      }
      [_super$key]() {}
    }
    function _method() {}
    return A;
  }
};
