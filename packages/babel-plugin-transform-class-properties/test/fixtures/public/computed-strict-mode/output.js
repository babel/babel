var _x, _call, _ref, _unchanged;
var A = (() => {
  "use strict";

  _x = x = 1;
  _call = function () {
    return this;
  }.call();
  _ref = (() => {
    delete object.x;
  })();
  _unchanged = unchanged();
  function A() {
    babelHelpers.classCallCheck(this, A);
    babelHelpers.defineProperty(this, _x, 1);
    babelHelpers.defineProperty(this, _unchanged, 3);
  }
  babelHelpers.createClass(A, [{
    key: _ref,
    value: function () {}
  }]);
  babelHelpers.defineProperty(A, _call, 2);
  return A;
})();
function* gen() {
  var _yield$x, _ref2;
  _yield$x = yield x = 1;
  _ref2 = ({
    [yield]() {}
  }, x = 1);
  var B = /*#__PURE__*/babelHelpers.createClass(function B() {
    "use strict";

    babelHelpers.classCallCheck(this, B);
    babelHelpers.defineProperty(this, _yield$x, 1);
    babelHelpers.defineProperty(this, _ref2, 2);
  });
}
async function asyncFn() {
  var _ref3;
  _ref3 = ({
    [await 1]() {}
  }, x = 1);
  var C = /*#__PURE__*/babelHelpers.createClass(function C() {
    "use strict";

    babelHelpers.classCallCheck(this, C);
    babelHelpers.defineProperty(this, _ref3, 1);
  });
}
