(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["require"], factory);
  } else if (typeof exports !== "undefined") {
    factory(function (id) {
      return require(id);
    });
  } else {
    var mod = {
      exports: {}
    };
    factory(function (id) {
      var ns;
      switch (id) {
        case "./no-interop.js":
          ns = global.noInterop;
          break;
        case "./node.js":
          ns = global.node;
          break;
        case "./babel.js":
          ns = global.babel;
          break;
      }
      if (ns === undefined) {
        throw new Error('Cannot find module "' + id + '"');
      }
      return ns;
    });
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_require) {
  "use strict";

  _require("./no-interop.js");
  _require(`./no-interop.js`);
  babelHelpers.interopRequireWildcard(_require("./node.js"), true);
  babelHelpers.interopRequireWildcard(_require("./babel.js"));
  babelHelpers.interopRequireWildcard(_require(`${getSpecifier()}`));
});
