function test() {
  var f;
  return function () {
    function f() {}
    return f.name;
  }();
}
