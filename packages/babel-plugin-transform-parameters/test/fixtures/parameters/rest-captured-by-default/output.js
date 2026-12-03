function read() {
  var y = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : babelHelpers.setFunctionName(function () {
    return x;
  }, "y");
  for (var _len = arguments.length, _x = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _x[_key - 1] = arguments[_key];
  }
  var x = _x;
  return function (x) {
    var x;
    x = 9;
    return [y(), x];
  }(x);
}
function direct() {
  var y = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 1;
  for (var _len2 = arguments.length, x = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    x[_key2 - 1] = arguments[_key2];
  }
  var x = 9;
  return [y, x];
}
