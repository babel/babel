var i = "outer";

function f(o) {
  if (o) {
    let i = 1, { a, ...rest } = o;
  }
  return i;
}

expect(f({})).toBe("outer");

function g(o) {
  const i = 0, { a, ...rest } = o;
  i = 1;
}

expect(() => g({})).toThrow(TypeError);
