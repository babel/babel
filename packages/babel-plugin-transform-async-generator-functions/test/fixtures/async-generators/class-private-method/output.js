let C = /*#__PURE__*/(() => {
  "use strict";

  var _C_brand = /*#__PURE__*/new WeakSet();
  class C {
    constructor() {
      babelHelpers.classPrivateMethodInitSpec(this, _C_brand);
    }
  }
  function _g() {
    var _this = this;
    return babelHelpers.wrapAsyncGenerator(function* () {
      _this;
      yield babelHelpers.awaitAsyncGenerator(1);
      yield 2;
      return 3;
    })();
  }
  return C;
})();
