(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["require", "exports"], factory);
  } else if (typeof exports !== "undefined") {
    factory(function (id) {
      return require(id);
    }, exports);
  } else {
    var mod = {
      exports: {}
    };
    factory(function (id) {
      var ns;
      switch (id) {
        case "./foo.js":
          ns = global.foo;
          break;
        case "./bar.js":
          ns = global.bar;
          break;
      }
      if (ns === undefined) {
        throw new Error('Cannot find module "' + id + '"');
      }
      return ns;
    }, mod.exports);
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_require, _exports) {
  "use strict";

  Object.defineProperty(_exports, "__esModule", {
    value: true
  });
  _exports.ns = _exports.default = void 0;
  const ns = _exports.ns = babelHelpers.interopRequireWildcard(_require("./foo.js"));
  var _default = _exports.default = babelHelpers.interopRequireWildcard(_require("./bar.js"));
});
