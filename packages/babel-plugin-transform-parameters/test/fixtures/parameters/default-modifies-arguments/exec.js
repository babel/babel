var f = (function () {
  "use strict";
  return function (a = (arguments[1] = 99), b = Number()) {
    return [a, b, arguments[1]];
  };
})();
expect(f(undefined, 7)).toEqual([99, 7, 99]);

function g(a = (arguments[1] = 99), ...r) {
  return [r, arguments[1]];
}
expect(g(undefined, 1, 2)).toEqual([[1, 2], 99]);

function h(a = eval("arguments[1] = 99"), b) {
  return [b, arguments[1]];
}
expect(h(undefined, 7)).toEqual([7, 99]);
