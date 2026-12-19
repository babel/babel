class Base {
  superMethod() {
    return 'good';
  }
}
let Sub = /*#__PURE__*/(_Sub => {
  "use strict";

  var _privateMethod = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("privateMethod");
  class Sub extends Base {
    constructor(...args) {
      super(...args);
      Object.defineProperty(this, _privateMethod, {
        value: _privateMethod2
      });
    }
    superMethod() {
      return 'bad';
    }
    publicMethod() {
      return babelHelpers.classPrivateFieldLooseBase(this, _privateMethod)[_privateMethod]();
    }
  }
  _Sub = Sub;
  function _privateMethod2() {
    return babelHelpers.superPropGet(_Sub.prototype, "superMethod", this, 2)([]);
  }
  return Sub;
})();
