System.register(["foo"], function (_export, _context) {
  "use strict";

  var _starExcludes = {
    "__proto__": null
  };
  _starExcludes.__proto__ = 1;
  return {
    setters: [function (_foo) {
      var _exportObj = {
        __proto__: null
      };
      for (var _key in _foo) {
        if ({}.hasOwnProperty.call(_starExcludes, _key)) continue;
        if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _foo[_key];
      }
      _exportObj.default = _foo.baz;
      _exportObj.__proto__ = _foo["__proto__"];
      _export(_exportObj);
    }],
    execute: function () {}
  };
});
