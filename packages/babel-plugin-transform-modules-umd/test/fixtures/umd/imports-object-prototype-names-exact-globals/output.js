(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["constructor", "./toString.js"], factory);
  } else if (typeof exports !== "undefined") {
    factory(require("constructor"), require("./toString.js"));
  } else {
    var mod = {
      exports: {}
    };
    factory(global.constructor, global.toStringJs);
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_constructor, _toString) {
  "use strict";

  _constructor = babelHelpers.interopRequireDefault(_constructor);
  _toString = babelHelpers.interopRequireDefault(_toString);
});
