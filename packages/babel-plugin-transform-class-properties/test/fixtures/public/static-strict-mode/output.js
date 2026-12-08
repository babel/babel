var A = /*#__PURE__*/babelHelpers.createClass(function A() {
  "use strict";

  babelHelpers.classCallCheck(this, A);
});
babelHelpers.defineProperty(A, "value", function () {
  "use strict";

  return this;
}());
babelHelpers.defineProperty(A, "method", function () {
  "use strict";

  return this;
});
babelHelpers.defineProperty(A, "arrow", () => {
  "use strict";

  x = 1;
});
babelHelpers.defineProperty(A, "concise", object => {
  "use strict";

  return object.x = 1;
});
babelHelpers.defineProperty(A, "nonSimple", (() => {
  "use strict";

  return function (a = 1) {
    return this;
  };
})());
babelHelpers.defineProperty(A, "unchanged", [key, () => key, /*#__PURE__*/function () {
  "use strict";

  function _class() {
    babelHelpers.classCallCheck(this, _class);
  }
  return babelHelpers.createClass(_class, [{
    key: "m",
    value: function m() {
      return this;
    }
  }]);
}()]);
