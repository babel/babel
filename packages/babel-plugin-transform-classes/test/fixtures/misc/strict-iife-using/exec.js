// A class in a using declaration is disposed of.
var disposed = false;
(function () {
  "use strict";
  using C = class {
    static [Symbol.dispose]() {
      disposed = true;
    }
    m() {}
  };
  return C;
})();
expect(disposed).toBe(true);
