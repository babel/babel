var outer;
function declaredOutside() {
  outer = a();
  var A = /*#__PURE__*/function (_outer) {
    "use strict";

    function A() {
      babelHelpers.classCallCheck(this, A);
    }
    return babelHelpers.createClass(A, [{
      key: _outer,
      value: function value() {}
    }]);
  }(outer);
}
function assignedOutside() {
  var key;
  key = b();
  return () => /*#__PURE__*/function (_key) {
    "use strict";

    function _class() {
      babelHelpers.classCallCheck(this, _class);
    }
    return babelHelpers.createClass(_class, [{
      key: _key,
      value: function value() {}
    }]);
  }(key);
}
function sameFunction() {
  var key;
  key = c();
  var A = /*#__PURE__*/function () {
    "use strict";

    function A() {
      babelHelpers.classCallCheck(this, A);
    }
    return babelHelpers.createClass(A, [{
      key: key,
      value: function value() {}
    }]);
  }();
}
