var _A;
class A {}
_A = A;
(() => {
  "use strict";

  _A.x = 1;
})();
(() => {
  "use strict";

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
