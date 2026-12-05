var o = "outer";
function f() {
  var r = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : o;
  return function () {
    {
      function o() {}
    }
    return [r, typeof o];
  }();
}
