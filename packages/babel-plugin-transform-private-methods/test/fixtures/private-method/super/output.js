class Base {
  superMethod() {
    return 'good';
  }
}
var Sub = /*#__PURE__*/(_Sub => {
  "use strict";

  var _Sub_brand = /*#__PURE__*/new WeakSet();
  class Sub extends Base {
    constructor(...args) {
      super(...args);
      babelHelpers.classPrivateMethodInitSpec(this, _Sub_brand);
    }
    superMethod() {
      return 'bad';
    }
    publicMethod() {
      return babelHelpers.assertClassBrand(_Sub_brand, this, _privateMethod).call(this);
    }
  }
  _Sub = Sub;
  function _privateMethod() {
    return babelHelpers.superPropGet(_Sub.prototype, "superMethod", this, 2)([]);
  }
  return Sub;
})();
