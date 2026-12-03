function f() {
  let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : [b];
  for (var _len = arguments.length, _b = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _b[_key - 1] = arguments[_key];
  }
  let b = _b;
  return b;
}
function g() {
  let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : b.length;
  for (var _len2 = arguments.length, _b2 = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _b2[_key2 - 1] = arguments[_key2];
  }
  let b = _b2;
}
function h() {
  let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : b = 1;
  for (var _len3 = arguments.length, _b3 = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
    _b3[_key3 - 1] = arguments[_key3];
  }
  let b = _b3;
}
