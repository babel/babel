// A direct eval after the class can observe that the binding is immutable.
expect(() => {
  (() => {
    "use strict";
    const C = class {
      m() {}
    };
    eval("C = null");
    return C;
  })();
}).toThrow(TypeError);
