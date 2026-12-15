System.register(["dep"], function (_export, _context) {
  "use strict";

  var value;
  return {
    setters: [function (_dep) {
      value = _dep.value;
      var _exportObj = {
        __proto__: null
      };
      for (var _key in _dep) {
        if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _dep[_key];
      }
      _exportObj.default = value;
      _export(_exportObj);
    }],
    execute: function () {}
  };
});
