function f() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  var y = arguments.length > 1 ? arguments[1] : undefined;
  return function (y) {
    ;
    "use strict";
    function y() {}
    return function () {
      return typeof this;
    }();
  }(y);
}
function g() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  var y = arguments.length > 1 ? arguments[1] : undefined;
  return function (y) {
    ;
    "use strict";
    function y() {}
    return function () {
      return typeof this;
    }();
  }(y);
}
function h() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  for (var _len = arguments.length, _ref = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _ref[_key - 1] = arguments[_key];
  }
  var y = _ref[0];
  return function (y) {
    ;
    "foo";
    var y = 2;
    return [x, y];
  }(y);
}
function i() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  "foo";
  {
    "bar";
  }
  return x;
}
