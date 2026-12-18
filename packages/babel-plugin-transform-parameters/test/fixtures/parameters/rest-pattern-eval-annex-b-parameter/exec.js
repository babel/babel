// A function declared in a block is only declared as a `var` of the function
// (Annex B) when its name is not a parameter: the rest parameter declared
// with `var`, for the direct eval, must keep that exclusion.
function f(...[a]) {
  eval("");
  {
    function a() {}
  }
  return typeof a;
}
expect(f(1)).toBe("number");

function g(x = () => a, ...a) {
  eval("");
  {
    function a() {}
  }
  return [typeof a, typeof x()];
}
expect(g(undefined, 1)).toEqual(["object", "object"]);
