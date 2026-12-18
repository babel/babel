function read(x) {
  var y = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : babelHelpers.setFunctionName(function () {
    return x;
  }, "y");
  return function (x) {
    var x;
    x = 9;
    return [y(), x];
  }(x);
}
function direct(x) {
  var y = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : x;
  x = 9;
  return [y, x];
}
