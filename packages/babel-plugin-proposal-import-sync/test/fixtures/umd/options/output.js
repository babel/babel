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
        case "./foo.json":
          ns = global.foo;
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

  ({
    with: {
      type: "json"
    }
  }), babelHelpers.interopRequireWildcard(_require("./foo.json"));
  (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(getSpecifier(), getOptions());
});
