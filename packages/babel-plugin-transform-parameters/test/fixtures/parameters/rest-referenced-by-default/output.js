function f() {
  var c = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : z.length;
  for (var _len = arguments.length, _z = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _z[_key - 1] = arguments[_key];
  }
  var z = _z;
  return [c, z];
}
function g() {
  var b = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : (0, a);
  for (var _len2 = arguments.length, _a = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _a[_key2 - 1] = arguments[_key2];
  }
  var a = _a;
  return function (a) {
    function a() {}
    return typeof a;
  }(a);
}
