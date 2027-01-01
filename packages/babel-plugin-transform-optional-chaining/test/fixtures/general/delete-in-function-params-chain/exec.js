// In a parameter default, a deleted chain that needs a temporary variable is
// wrapped in an arrow function together with its `delete`, so that the
// property is deleted rather than read.
function f(a, r = delete a.x?.y.z) {
  return r;
}

const obj = { x: { y: { z: 1 } } };
expect(f(obj)).toBe(true);
expect(obj).toEqual({ x: { y: {} } });

expect(f({ x: null })).toBe(true);
expect(f({})).toBe(true);
expect(() => f({ x: {} })).toThrow(TypeError);

function g(a, r = delete a.x?.y?.z) {
  return r;
}

const obj2 = { x: { y: { z: 1 } } };
expect(g(obj2)).toBe(true);
expect(obj2).toEqual({ x: { y: {} } });

expect(g({ x: {} })).toBe(true);
expect(g({})).toBe(true);

// Another chain in the arguments of the deleted one
const args = [];
const target = { r: 1 };
const b = {
  m() {
    return {
      n(arg) {
        args.push(arg);
        return target;
      },
    };
  },
};

function h(b, o, r = delete b?.m().n(o.p?.m().q)?.r) {
  return r;
}

expect(h(b, { p: { m: () => ({ q: "q" }) } })).toBe(true);
expect(target).toEqual({});
expect(h(b, {})).toBe(true);
expect(h(null, {})).toBe(true);
expect(args).toEqual(["q", undefined]);
