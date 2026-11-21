define(["require"], function (_require) {
  "use strict";

  // Without @babel/plugin-proposal-import-sync, `import.sync()` must not be
  // compiled like `import()`.
  import.sync("./foo.js");
  new Promise((_resolve, _reject) => _require(["./bar.js"], imported => _resolve(babelHelpers.interopRequireWildcard(imported)), _reject));
});
