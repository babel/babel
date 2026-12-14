const Module = require('module');
const path = require('path');
const register = require('../../..');

register( {
  ignore: [],
  babelrc: false,
  configFile: false,
  plugins: [require.resolve("./plugin")]
} );

// Module.createRequire is only available on Node.js >= 12.2
function createRequire(filename) {
  if (Module.createRequire) return Module.createRequire(filename);
  const mod = new Module(filename);
  mod.filename = filename;
  mod.paths = Module._nodeModulePaths(path.dirname(filename));
  return id => mod.require(id);
}

// Load the same copy of convert-source-map that @babel/core uses
const coreRequire = createRequire(require.resolve('@babel/core'));

console.log(
  JSON.stringify({
    convertSourceMap: coreRequire('convert-source-map').fromObject.toString()
  })
);
