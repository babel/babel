"use strict";

async function f() {
  var _options;
  await (_options = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespace(_extractExports => (_extractExports(_options), Promise.resolve().then(() => require("./no-interop.js")))));
}
