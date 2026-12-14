// A function declared later in the strict function reads the class before its
// definition.
var types = [];
var C = function () {
  "use strict";

  init();
  var C = /*#__PURE__*/function () {
    function C() {
      babelHelpers.classCallCheck(this, C);
    }
    return babelHelpers.createClass(C, [{
      key: "m",
      value: function m() {}
    }]);
  }();
  function init() {
    types.push(typeof C, eval("typeof C"));
  }
  return C;
}();
expect(types).toEqual(["undefined", "undefined"]);
