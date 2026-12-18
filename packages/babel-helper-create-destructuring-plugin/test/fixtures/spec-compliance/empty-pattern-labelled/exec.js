function f() {
  label: var {} = {};
  "use strict";
  return this;
}

function g() {
  outer: inner: ({} = {});
  "use strict";
  return this;
}

function h(o) {
  with (o) label: var {} = {};
  with (o) label: ({} = {});
  return 1;
}

// The string is not a directive: the functions are sloppy
expect(typeof f.call(1)).toBe("object");
expect(typeof g.call(1)).toBe("object");
expect(h({})).toBe(1);
