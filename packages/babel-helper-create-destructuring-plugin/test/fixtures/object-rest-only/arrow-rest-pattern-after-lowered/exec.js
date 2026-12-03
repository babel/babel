// The rest parameter of an arrow function is not read from `arguments`,
// which is the one of the enclosing function.
function outer() {
  return ({ ...y }, ...[r]) => [y, r];
}
expect(outer("oa0", "oa1")({ q: 1 }, "r0", "b0")).toEqual([{ q: 1 }, "r0"]);

var f = ({ a, ...others }, ...[first, second]) => [a, others, first, second];
expect(f({ a: 1, q: 2 }, "r0", "r1")).toEqual([1, { q: 2 }, "r0", "r1"]);

class C {
  f = ({ ...y }, ...[a]) => [y, a];
}
expect(new C().f({ q: 1 }, "r0")).toEqual([{ q: 1 }, "r0"]);
