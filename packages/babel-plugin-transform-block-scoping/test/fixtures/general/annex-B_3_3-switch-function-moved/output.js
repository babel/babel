function test() {
  var result;
  {
    var _f = function f(n) {
      return n ? f(n - 1) : 1;
    };
    switch (0) {
      case 0:
        result = _f(1);
    }
  }
  var f = /*#__PURE__*/babelHelpers.createClass(function f() {
    "use strict";

    babelHelpers.classCallCheck(this, f);
  });
  return result;
}
