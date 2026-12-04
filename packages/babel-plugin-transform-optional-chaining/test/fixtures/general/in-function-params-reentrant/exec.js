// The temporary variables of a chain in a parameter default must not be
// shared between calls: here the getter of `c` calls `f` again after the
// receiver `a.b` has been memoised, and before it is used as `this`.
let depth = 0;
const inner = {
  b: {
    c() {
      return "inner";
    },
  },
};
const outerB = {
  get c() {
    if (depth++ === 0) expect(f(inner)).toBe("inner");
    return function () {
      return this;
    };
  },
};

function f(a, r = a?.b.c?.()) {
  return r;
}

expect(f({ b: outerB })).toBe(outerB);
expect(depth).toBe(1);
