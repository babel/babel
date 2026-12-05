// A parameter is in its TDZ for the patterns before it
function f({ a = b }, b) {
  return a;
}
expect(() => f({}, 1)).toThrow(ReferenceError);
expect(f({ a: 2 }, 1)).toBe(2);
expect(f.length).toBe(2);

function g([a = b], b, c) {
  return a;
}
expect(() => g([], 1)).toThrow(ReferenceError);
expect(g([2], 1)).toBe(2);

const h = ({ a = b }, b) => a;
expect(() => h({}, 1)).toThrow(ReferenceError);
expect(h({ a: 2 }, 1)).toBe(2);

// Read by a closure, which may run before it is initialized
function i({ a = () => b }, b) {
  return a();
}
expect(i({}, 1)).toBe(1);
