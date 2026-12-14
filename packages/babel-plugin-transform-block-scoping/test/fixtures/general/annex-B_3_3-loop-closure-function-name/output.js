function test() {
  var seen;
  var _loop = function () {
    function f() {}
    seen = f.name;
  };
  for (var i of [1]) {
    _loop();
  }
  var f;
  return seen;
}
