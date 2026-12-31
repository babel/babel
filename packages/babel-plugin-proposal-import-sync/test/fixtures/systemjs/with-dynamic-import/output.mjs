System.register(["./foo.js"], function (_export, _context) {
  "use strict";

  var foo, sync, promise;
  function _importSync(id) {
    var ns = System.get(System.resolve(id, _context.meta.url));
    if (ns == null) {
      throw new TypeError('Module "' + id + '" ' + (ns === null ? "failed to evaluate" : "is not available synchronously"));
    }
    return ns;
  }
  return {
    setters: [function (_fooJs) {
      foo = _fooJs.default;
    }],
    execute: function () {
      _export("sync", sync = _importSync("./bar.js"));
      _export("promise", promise = _context.import("./baz.js"));
    }
  };
});
