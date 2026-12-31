System.register(["./other.mjs"], function (_export, _context) {
  "use strict";

  var foo, bar;
  var _starExcludes = {
    "default exports": 1,
    "bar": 1
  };
  return {
    setters: [function (_otherMjs) {
      var _exportObj = {
        __proto__: null
      };
      for (var _key in _otherMjs) {
        if ({}.hasOwnProperty.call(_starExcludes, _key)) continue;
        if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _otherMjs[_key];
      }
      _exportObj["default exports"] = _otherMjs.foo;
      _exportObj.bar = _otherMjs.bar;
      _export(_exportObj);
    }],
    execute: function () {}
  };
});
