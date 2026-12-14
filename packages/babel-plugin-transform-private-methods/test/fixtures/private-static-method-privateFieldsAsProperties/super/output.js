class Base {
  static basePublicStaticMethod() {
    return 'good';
  }
}
let Sub = (_Sub => {
  "use strict";

  var _subStaticPrivateMethod = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("subStaticPrivateMethod");
  class Sub extends Base {
    static basePublicStaticMethod() {
      return 'bad';
    }
    static check() {
      babelHelpers.classPrivateFieldLooseBase(Sub, _subStaticPrivateMethod)[_subStaticPrivateMethod]();
    }
  }
  _Sub = Sub;
  function _subStaticPrivateMethod2() {
    return babelHelpers.superPropGet(_Sub, "basePublicStaticMethod", this, 2)([]);
  }
  Object.defineProperty(Sub, _subStaticPrivateMethod, {
    value: _subStaticPrivateMethod2
  });
  return Sub;
})();
