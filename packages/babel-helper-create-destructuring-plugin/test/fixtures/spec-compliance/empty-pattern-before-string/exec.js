function f(a = 1) {
  var {} = {};
  "use strict";
  return this;
}

function g() {
  ({} = {});
  "use strict";
  return this;
}

function h() {
  var {} = {};
  var {} = {};
  "use strict";
  return this;
}

// The string is not a directive: the functions are sloppy
expect(typeof f.call(1)).toBe("object");
expect(typeof g.call(1)).toBe("object");
expect(typeof h.call(1)).toBe("object");
