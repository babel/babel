System.register(["star", "named"], function (_export, _context) {
  "use strict";

  var count, a, value;
  function fn() {}
  var _starExcludes = {
    "count": 1,
    "a": 1,
    "fn": 1,
    "__proto__": null,
    "quoted-name": 1,
    "direct": 1,
    "ns": 1
  };
  _starExcludes.__proto__ = 1;
  _export("fn", fn);
  return {
    setters: [function (_star) {
      count = _star.count;
      var _exportObj = {
        __proto__: null
      };
      for (var _key in _star) {
        if ({}.hasOwnProperty.call(_starExcludes, _key)) continue;
        if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _star[_key];
      }
      _exportObj.count = count;
      _export(_exportObj);
    }, function (_named) {
      _export({
        direct: _named.x,
        ns: _named
      });
    }],
    execute: function () {
      _export("a", a = "local");
      _export("quoted-name", _export("__proto__", value = 42));
    }
  };
});
