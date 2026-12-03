function f() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  with ({});
  return x;
}
function g() {
  for (var _len = arguments.length, _ref = new Array(_len), _key = 0; _key < _len; _key++) {
    _ref[_key] = arguments[_key];
  }
  var x = _ref[0];
  with ({}) label: ;
  return x;
}
function h() {
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  for (var _len2 = arguments.length, _ref2 = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _ref2[_key2 - 1] = arguments[_key2];
  }
  var y = _ref2[0];
  return function (y) {
    with ({});
    var y = 2;
    return [x, y];
  }(y);
}
