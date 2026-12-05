async function f() {
  var _options, _options2, _options3;
  await (_options = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespace(_extractExports => import("./a.js", _extractExports(_options))));
  await (_options2 = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespace(_extractExports2 => import(`./a.js`, _extractExports2(_options2))));
  _options3 = {
    exports: await getExports()
  }, babelHelpers.filterModuleNamespaceSync(_extractExports3 => import.sync("./a.js", _extractExports3(_options3)));
}
