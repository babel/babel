System.register([], function (_export, _context) {
  "use strict";

  var ns;
  function _importSync(id) {
    var ns = System.get(System.resolve(id, _context.meta.url));
    if (ns == null) {
      throw new TypeError('Module "' + id + '" ' + (ns === null ? "failed to evaluate" : "is not available synchronously"));
    }
    return ns;
  }
  return {
    setters: [],
    execute: function () {
      _export("ns", ns = _importSync(`${getSpecifier()}`));
    }
  };
});
