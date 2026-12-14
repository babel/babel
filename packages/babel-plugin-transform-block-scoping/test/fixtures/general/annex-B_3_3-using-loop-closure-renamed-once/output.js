function test() {
  var a, result;
  try {
    var _usingCtx = babelHelpers.usingCtx();
    var r = _usingCtx.u(null);
    {
      var f = /*#__PURE__*/babelHelpers.createClass(function f() {
        "use strict";

        babelHelpers.classCallCheck(this, f);
      });
      var _loop = function () {
        {
          var _f = function () {
            return 1;
          };
          result = _f();
        }
      };
      for (var i = 0; i < 1; i++) {
        _loop();
      }
    }
  } catch (_) {
    _usingCtx.e = _;
  } finally {
    _usingCtx.d();
  }
  return result;
}
