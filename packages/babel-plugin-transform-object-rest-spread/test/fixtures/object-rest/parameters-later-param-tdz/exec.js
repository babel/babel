// A parameter is in its TDZ for the patterns before it, also when they are
// moved into the body.
function f({ a = b, ...r }, b) {
  return a;
}
expect(() => f({}, 1)).toThrow(ReferenceError);
expect(f({ a: 2 }, 1)).toBe(2);
expect(f.length).toBe(2);

function g({ a = b, ...r }, b = 1) {
  return [a, b];
}
expect(() => g({})).toThrow(ReferenceError);
expect(g({ a: 2 })).toEqual([2, 1]);
expect(g.length).toBe(1);

function h({ a = b, ...r }, ...b) {
  return [a, b];
}
expect(() => h({}, 1)).toThrow(ReferenceError);
expect(h({ a: 2 }, 1)).toEqual([2, [1]]);

function i([{ a = b, ...r }, b]) {
  return a;
}
expect(() => i([{}, 1])).toThrow(ReferenceError);
expect(i([{ a: 2 }, 1])).toBe(2);

function j({ ...r }, { a = b }, b) {
  return a;
}
expect(() => j({}, {}, 1)).toThrow(ReferenceError);
expect(j({}, { a: 2 }, 1)).toBe(2);

// Read by a closure, which may run before it is initialized
function k({ a = () => b, ...r }, b) {
  return a();
}
expect(k({}, 1)).toBe(1);

// Bound before the pattern
function l(b, [c, { a = b + c, ...r }]) {
  return a;
}
expect(l(1, [2, {}])).toBe(3);
