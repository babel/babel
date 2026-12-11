class Cl {
  test() {
    return _foo.call(Cl);
  }
}
function* _foo() {
  "use strict";

  yield 2;
  return 3;
}
