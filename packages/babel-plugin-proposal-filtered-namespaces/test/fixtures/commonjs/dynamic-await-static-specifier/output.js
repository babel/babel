"use strict";

async function f() {
  var _options, _options2;
  await (_options = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespace(_extractExports => (_extractExports(_options), Promise.resolve().then(() => require("./no-interop.js")))));
  _options2 = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespaceSync(_extractExports2 => (_extractExports2(_options2), require("./no-interop.js")));
}
