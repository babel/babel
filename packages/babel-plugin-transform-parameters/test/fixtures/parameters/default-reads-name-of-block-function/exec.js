// A sloppy function declared in a block is also declared as `var` by the
// function body (Annex B), which the parameters can't see.
var o = "outer";

function f(r = o) {
  {
    function o() {}
  }
  return [r, typeof o];
}
expect(f()).toEqual(["outer", "function"]);

function g([r = () => o]) {
  if (r) {
    function o() {}
  }
  return [r(), typeof o];
}
expect(g([])).toEqual(["outer", "function"]);
