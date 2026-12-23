// Without @babel/plugin-proposal-import-sync, `import.sync()` must not be
// compiled like `import()`.
import.sync("./foo.js");
import("./bar.js");
