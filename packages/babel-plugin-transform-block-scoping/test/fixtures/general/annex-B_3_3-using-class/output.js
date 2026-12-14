function test() {
  var a;
  try {
    var _usingCtx = babelHelpers.usingCtx();
    var r = _usingCtx.u(null);
    var F = /*#__PURE__*/function () {
      "use strict";

      function F() {
        babelHelpers.classCallCheck(this, F);
      }
      return babelHelpers.createClass(F, null, [{
        key: "x",
        value: function x() {}
      }]);
    }();
    {
      var _F = function () {};
    }
    return typeof F.x;
  } catch (_) {
    _usingCtx.e = _;
  } finally {
    _usingCtx.d();
  }
}
