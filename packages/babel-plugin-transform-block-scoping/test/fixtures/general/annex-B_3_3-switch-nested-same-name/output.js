function test() {
  var a;
  switch (0) {
    case 0:
      var f = function () {
        return 1;
      };
      {
        var _f = function () {
          return 2;
        };
      }
      return f();
  }
}
