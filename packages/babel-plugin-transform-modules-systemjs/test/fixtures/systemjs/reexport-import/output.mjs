System.register(["dep"], function (_export, _context) {
  "use strict";

  var initial, value, ns;
  return {
    setters: [function (_dep) {
      initial = _dep.default;
      value = _dep.count;
      ns = _dep;
      _export({
        initial: initial,
        before: value,
        after: value,
        ns: ns,
        direct: _dep.other
      });
    }],
    execute: function () {
      _export("default", value);
    }
  };
});
