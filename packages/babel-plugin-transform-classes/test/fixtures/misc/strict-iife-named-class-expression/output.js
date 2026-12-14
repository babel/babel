// A strict IIFE that returns a variable initialized with a class expression
// of another name is not a class moved into a strict function.
const C = (() => {
  "use strict";

  const C = /*#__PURE__*/function () {
    function Inner() {
      babelHelpers.classCallCheck(this, Inner);
    }
    return babelHelpers.createClass(Inner, [{
      key: "m",
      value: function m() {}
    }]);
  }();
  return C;
})();
expect(C.name).toBe("Inner");
expect(new C()).toBeInstanceOf(C);
