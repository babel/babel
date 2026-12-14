var Foo = (() => {
  "use strict";

  var Foo = /*#__PURE__*/babelHelpers.createClass(function Foo() {
    babelHelpers.classCallCheck(this, Foo);
    babelHelpers.defineProperty(this, "x", delete this);
  });
  babelHelpers.defineProperty(Foo, "x", true);
  return Foo;
})();
