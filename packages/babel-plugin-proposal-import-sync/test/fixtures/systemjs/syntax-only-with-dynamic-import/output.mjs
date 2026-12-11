System.register([], function (_export, _context) {
  "use strict";

  return {
    setters: [],
    execute: function () {
      // Without @babel/plugin-proposal-import-sync, `import.sync()` must not be
      // compiled like `import()`.
      import.sync("./foo.js");
      _context.import("./bar.js");
    }
  };
});
