class Base {
  static basePublicStaticMethod() {
    return 'good';
  }
}
var Sub = /*#__PURE__*/(_Sub => {
  "use strict";

  class Sub extends Base {
    static basePublicStaticMethod() {
      return 'bad';
    }
    static check() {
      _subStaticPrivateMethod.call(Sub);
    }
  }
  _Sub = Sub;
  function _subStaticPrivateMethod() {
    return babelHelpers.superPropGet(_Sub, "basePublicStaticMethod", this, 2)([]);
  }
  return Sub;
})();
