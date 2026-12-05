var _exports;
babelHelpers.createModuleNsFilter(_exports = ["a", "b"])(import.sync("./a.js", {
  exports: _exports
}));
babelHelpers.filterModuleNamespaceSync(_extractExports => import.sync("./a.js", _extractExports(options)));
import.sync("./a.js", {
  with: {}
});
import.sync("./a.js");
async function* f() {
  var _specifier, _options;
  _specifier = await x, _options = yield y, babelHelpers.filterModuleNamespaceSync(_extractExports2 => import.sync(_specifier, _extractExports2(_options)));
}
