// A function declared later in the strict function reads the class before its
// definition.
var types = [];
var C = (function () {
  "use strict";
  init();
  var C = class {
    m() {}
  };
  function init() {
    types.push(typeof C, eval("typeof C"));
  }
  return C;
})();
expect(types).toEqual(["undefined", "undefined"]);
