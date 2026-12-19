function test() {
  var a;
  {
    var f = function f() {
      return 1;
    };
    switch (0) {
      case 0:
        {
          var _f = function () {
            return 2;
          };
        }
        return f();
    }
  }
}
