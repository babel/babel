function f() {
  var a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  for (var _len = arguments.length, _ref = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _ref[_key - 1] = arguments[_key];
  }
  var b = _ref[0];
  return function (b) {
    var b = 2;
    return [a, b];
  }(b);
}
function g() {
  var a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  for (var _len2 = arguments.length, _ref2 = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _ref2[_key2 - 1] = arguments[_key2];
  }
  var b = _ref2[0];
  return function (b) {
    if (b) {}
    var b = 2;
    return [a, b];
  }(b);
}
