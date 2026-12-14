function test() {
  var a;
  var x = function () {
    function f() {}
    return f.name;
  }();
  var f = /*#__PURE__*/babelHelpers.createClass(function f() {
    "use strict";

    babelHelpers.classCallCheck(this, f);
  });
  return x;
}
