var A = (() => {
  "use strict";

  var A = /*#__PURE__*/babelHelpers.createClass(function A() {
    babelHelpers.classCallCheck(this, A);
  });
  babelHelpers.defineProperty(A, "value", function () {
    return this;
  }());
  babelHelpers.defineProperty(A, "method", function () {
    return this;
  });
  babelHelpers.defineProperty(A, "arrow", () => {
    x = 1;
  });
  babelHelpers.defineProperty(A, "concise", object => object.x = 1);
  babelHelpers.defineProperty(A, "nonSimple", function (a = 1) {
    return this;
  });
  babelHelpers.defineProperty(A, "strictMethod", {
    [object.x = 1]() {
      "use strict";
    }
  });
  babelHelpers.defineProperty(A, "unchanged", [key, () => key, /*#__PURE__*/function () {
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
  return A;
})();
