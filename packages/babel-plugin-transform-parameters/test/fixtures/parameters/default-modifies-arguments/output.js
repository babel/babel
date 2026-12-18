function f() {
  arguments = function () {
    "use strict";

    return arguments;
  }.apply(void 0, arguments);
  var _arguments = Array.prototype.slice.call(arguments);
  var a = _arguments.length > 0 && _arguments[0] !== undefined ? _arguments[0] : arguments[1] = 99;
  var b = _arguments.length > 1 && _arguments[1] !== undefined ? _arguments[1] : Number();
  return [a, b];
}
function g() {
  arguments = function () {
    "use strict";

    return arguments;
  }.apply(void 0, arguments);
  var _arguments2 = Array.prototype.slice.call(arguments);
  var a = _arguments2.length > 0 && _arguments2[0] !== undefined ? _arguments2[0] : arguments[1] = 99;
  for (var _len = _arguments2.length, r = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    r[_key - 1] = _arguments2[_key];
  }
  return r;
}
function h() {
  var a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : babelHelpers.setFunctionName(function () {}, "a");
  var b = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 1;
  return arguments[1];
}
