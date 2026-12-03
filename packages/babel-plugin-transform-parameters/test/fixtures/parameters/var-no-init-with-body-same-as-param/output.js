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
