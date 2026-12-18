// The default values referencing the rest parameter are only evaluated when
// the argument is missing, in the TDZ of the rest parameter.
function f(c = z.length, ...z) {
  return [c, z];
}
expect(f(5, 6)).toEqual([5, [6]]);

function g(b = (0, a), ...a) {
  function a() {}
  return typeof a;
}
expect(g(0, 1)).toBe("function");
