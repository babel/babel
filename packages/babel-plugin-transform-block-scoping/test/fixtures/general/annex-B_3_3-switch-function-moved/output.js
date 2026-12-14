function test() {
  var result;
  switch (0) {
    case 0:
      var _f = function (n) {
        return n ? _f(n - 1) : 1;
      };
      result = _f(1);
  }
  var f = /*#__PURE__*/babelHelpers.createClass(function f() {
    "use strict";

    babelHelpers.classCallCheck(this, f);
  });
  return result;
}
