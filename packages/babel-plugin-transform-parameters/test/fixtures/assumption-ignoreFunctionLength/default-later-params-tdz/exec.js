// A parameter is in its TDZ for the default values before it
function f(a = b, b) {
  return a;
}
expect(() => f(undefined, 1)).toThrow(ReferenceError);
expect(f(2, 1)).toBe(2);

function g(a = b, b = 1) {
  return a;
}
expect(() => g()).toThrow(ReferenceError);
expect(g(2)).toBe(2);

// Read by a closure, which may run before it is initialized
function h(a = () => b, b = 1) {
  return a();
}
expect(h()).toBe(1);
