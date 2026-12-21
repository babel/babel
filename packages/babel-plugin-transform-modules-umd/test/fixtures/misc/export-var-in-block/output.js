(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["exports"], factory);
  } else if (typeof exports !== "undefined") {
    factory(exports);
  } else {
    var mod = {
      exports: {}
    };
    factory(mod.exports);
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_exports) {
  "use strict";

  Object.defineProperty(_exports, "__esModule", {
    value: true
  });
  _exports.c = _exports.b = _exports.a = void 0;
  var b;
  {
    var a = _exports.a = 7;
  }
  for ({
    b
  } = {
    b: 7
  }, _exports.b = b; false;) {}
  for (var c of [1, 7]) {
    _exports.c = c;
  }
});
