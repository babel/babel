System.register([], function (_export, _context2) {
  "use strict";

  var _importSync, _context;
  function f(_importSync2) {
    return _importSync3("./bar.js");
  }
  function _importSync3(id) {
    var ns = System.get(System.resolve(id, _context2.meta.url));
    if (ns == null) {
      throw new TypeError('Module "' + id + '" ' + (ns === null ? "failed to evaluate" : "is not available synchronously"));
    }
    return ns;
  }
  return {
    setters: [],
    execute: function () {
      _importSync = 1, _context = 2;
      _importSync3("./foo.js");
    }
  };
});
