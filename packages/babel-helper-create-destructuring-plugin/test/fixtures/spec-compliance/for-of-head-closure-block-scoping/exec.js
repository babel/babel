// The closures created by the head capture the bindings of their iteration
let out = [];
for (let { x: a, f = () => a } of [{ x: 1 }, { x: 2 }]) {
  out.push(f);
}
expect(out.map(f => f())).toEqual([1, 2]);

out = [];
for (let { a, f = () => r, ...r } of [{ a: 1, v: 1 }, { a: 2, v: 2 }]) {
  out.push(() => f().v);
}
expect(out.map(f => f())).toEqual([1, 2]);

out = [];
const save = f => (out.push(f), "x");
for (let [a = save(() => b), b] of [[void 0, 1], [void 0, 2]]) {}
expect(out.map(f => f())).toEqual([1, 2]);

out = [];
for (const { x, C = class { field = x; } } of [{ x: 1 }, { x: 2 }]) {
  out.push(() => new C().field);
}
expect(out.map(f => f())).toEqual([1, 2]);
