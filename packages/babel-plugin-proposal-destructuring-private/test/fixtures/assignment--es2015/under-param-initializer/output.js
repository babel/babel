var _m2;
let a;
let C = (_C => {
  "use strict";

  class C {
    static m(r = (_m2 = C, {
      a
    } = babelHelpers.assertClassBrand(C, _m2, _x)._, _m2)) {}
  }
  _C = C;
  var _x = {
    _: {
      a: 1,
      b: 2
    }
  };
  (() => {
    var _m;
    let b;
    (function f(r = (_m = _C, {
      b
    } = babelHelpers.assertClassBrand(_C, _m, _x)._, _m)) {})();
  })();
  return C;
})();
C.m();
