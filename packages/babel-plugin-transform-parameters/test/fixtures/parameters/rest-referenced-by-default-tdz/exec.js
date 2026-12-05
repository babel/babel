// A default value reads the rest parameter in its TDZ
function f(a = [b], ...b) {
  return b;
}

function g(a = b.length, ...b) {}

function h(a = (b = 1), ...b) {}

expect(() => f()).toThrow(ReferenceError);
expect(f(1, 2)).toEqual([2]);
expect(() => g()).toThrow(ReferenceError);
expect(() => h()).toThrow(ReferenceError);
