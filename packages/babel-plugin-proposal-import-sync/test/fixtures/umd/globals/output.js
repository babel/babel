(function (global, factory) {
  if (typeof define === "function" && define.amd) {
    define(["require", "foo-bar", "./baz.js"], factory);
  } else if (typeof exports !== "undefined") {
    factory(function (id) {
      return require(id);
    }, require("foo-bar"), require("./baz.js"));
  } else {
    var mod = {
      exports: {}
    };
    factory(function (id) {
      var ns;
      switch (id) {
        case "foo-bar":
          ns = global.fooBAR;
          break;
        case "./mylib/foo-bar":
          ns = global.mylib.fooBar;
          break;
      }
      if (ns === undefined) {
        throw new Error('Cannot find module "' + id + '"');
      }
      return ns;
    }, global.fooBAR, global.bazJs);
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_require, _fooBar, baz) {
  "use strict";

  baz = babelHelpers.interopRequireWildcard(baz);
  babelHelpers.interopRequireWildcard(_require("foo-bar"));
  babelHelpers.interopRequireWildcard(_require("./mylib/foo-bar"));
  babelHelpers.interopRequireWildcard(_require("foo-bar"));
  babelHelpers.interopRequireWildcard(_require(`${getSpecifier()}`));
});
