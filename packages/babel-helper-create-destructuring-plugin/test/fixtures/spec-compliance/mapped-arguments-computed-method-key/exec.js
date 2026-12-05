// The computed key of a method is evaluated with the arguments object of the
// enclosing function, which can change its parameters
let leak;
const src = { get a() { leak[0] = {}; return 1; } };

function f(src) {
  const a = { [(leak = arguments, "m")]() {} };
  let x;
  return ({ a: x } = src) === src;
}
expect(f(src)).toBe(false);

function g(src) {
  class A { [(leak = arguments, "m")]() {} }
  let x;
  return ({ a: x } = src) === src;
}
expect(g(src)).toBe(false);
