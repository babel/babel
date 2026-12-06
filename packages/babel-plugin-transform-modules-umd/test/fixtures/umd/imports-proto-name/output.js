(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["__proto__", "./__proto__.js"], factory);
  } else if (typeof exports !== "undefined") {
    factory(require("__proto__"), require("./__proto__.js"));
  } else {
    var mod = {
      exports: {}
    };
    factory(global.__proto__, global.__proto__);
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_proto__, _proto__2) {
  "use strict";

  _proto__ = babelHelpers.interopRequireDefault(_proto__);
  _proto__2 = babelHelpers.interopRequireDefault(_proto__2);
});
