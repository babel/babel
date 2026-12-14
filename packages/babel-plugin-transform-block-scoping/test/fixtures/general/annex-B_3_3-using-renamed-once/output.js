function test() {
  var a;
  try {
    var _usingCtx = babelHelpers.usingCtx();
    var r = _usingCtx.u(null);
    var g = 1;
    {
      var _g2 = 2;
      {
        var _g = function () {
          return 1;
        };
        return _g();
      }
    }
  } catch (_) {
    _usingCtx.e = _;
  } finally {
    _usingCtx.d();
  }
}
