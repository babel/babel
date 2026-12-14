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
  var _ref2 = _ref;
  function A() {
    babelHelpers.classCallCheck(this, A);
    babelHelpers.defineProperty(this, _x, 1);
    babelHelpers.defineProperty(this, _unchanged, 3);
  }
  babelHelpers.createClass(A, [{
    key: _ref2,
    value: function () {}
  }]);
  babelHelpers.defineProperty(A, _call, 2);
  return A;
})();
function* gen() {
  var _yield$x, _ref3;
  _yield$x = yield x = 1;
  _ref3 = ({
    [yield]() {}
  }, x = 1);
  var B = /*#__PURE__*/babelHelpers.createClass(function B() {
    "use strict";

    babelHelpers.classCallCheck(this, B);
    babelHelpers.defineProperty(this, _yield$x, 1);
    babelHelpers.defineProperty(this, _ref3, 2);
  });
}
async function asyncFn() {
  var _ref4;
  _ref4 = ({
    [await 1]() {}
  }, x = 1);
  var C = /*#__PURE__*/babelHelpers.createClass(function C() {
    "use strict";

    babelHelpers.classCallCheck(this, C);
    babelHelpers.defineProperty(this, _ref4, 1);
  });
}
