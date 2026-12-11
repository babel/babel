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
      throw new Error('Cannot find module "' + id + '"');
    });
    global.input = mod.exports;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : this, function (_require) {
  "use strict";

  async function f() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(await getSpecifier());
  }
  function* g() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))(yield);
  }
  function* h() {
    return (specifier => babelHelpers.interopRequireWildcard(_require(`${specifier}`)))({
      [yield]() {}
    });
  }
});
