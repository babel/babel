// The body moved into a function redeclares a parameter staying in the list:
// the declaration keeps the value of the parameter.
function* f({ x }, { ...y }) {
  var x;
  return [x, y];
}
expect(f({ x: 1 }, { q: 2 }).next().value).toEqual([1, { q: 2 }]);

var w = "outer";
function g({ x }, { ...r }, b = w) {
  var x;
  var w = "inner";
  return [x, r, b];
}
expect(g({ x: 1 }, { q: 2 })).toEqual([1, { q: 2 }, "outer"]);

function* h(x, cb = () => x, { ...y }) {
  var x;
  return [x, cb(), y];
}
expect(h(1, undefined, { q: 2 }).next().value).toEqual([1, 1, { q: 2 }]);

function* i([x], { ...y }) {
  if (!x) var x = "fallback";
  return [x, y];
}
expect(i([1], { q: 2 }).next().value).toEqual([1, { q: 2 }]);
