function f(x = 1, y) {
  var x;
  "use strict";
  function y() {}
  return (function () {
    return typeof this;
  })();
}

function g(x = 1, y) {
  label: var x;
  "use strict";
  function y() {}
  return (function () {
    return typeof this;
  })();
}

function h(x = 1, ...[y]) {
  var x;
  "foo";
  var y = 2;
  return [x, y];
}

function i(x = 1) {
  var x;
  "foo";
  {
    var x;
    "bar";
  }
  return x;
}

// The string is not a directive of the function wrapping the body, which
// stays sloppy
expect(f()).toBe("object");
expect(g()).toBe("object");

// The parameters are initialized before the string: nothing replaces the
// declaration
expect(h()).toEqual([1, 2]);
expect(h(5, 6)).toEqual([5, 2]);
expect(i()).toBe(1);
