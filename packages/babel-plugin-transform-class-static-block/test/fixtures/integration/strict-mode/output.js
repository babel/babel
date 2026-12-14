let A = (_A => {
  "use strict";

  class A {}
  _A = A;
  _A.x = 1;
  (() => {
    const fn = function () {
      return this;
    };
    fn();
  })();
  unchanged();
  (() => {
    let a = 1;
    a++;
  })();
  return A;
})();
