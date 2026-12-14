// A class in a using declaration is disposed of.
var disposed = false;
(function () {
  "use strict";

  using C = /*#__PURE__*/function () {
    function C() {
      babelHelpers.classCallCheck(this, C);
    }
    return babelHelpers.createClass(C, [{
      key: "m",
      value: function m() {}
    }], [{
      key: Symbol.dispose,
      value: function () {
        disposed = true;
      }
    }]);
  }();
  return C;
})();
expect(disposed).toBe(true);
