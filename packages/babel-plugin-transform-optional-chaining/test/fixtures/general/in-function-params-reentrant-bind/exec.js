// `(a?.b.c)()` memoises the receiver `a.b` that `c` is bound to, even though
// the base `a` is static. The temporary variable must not be shared between
// calls: here the getter of `c` calls the function again after `a.b` has
// been memoised, and before it is bound.
function test(f) {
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

  expect(f({ b: outerB })).toBe(outerB);
  expect(depth).toBe(1);
}

test(function (a, r = (a?.b.c)()) {
  return r;
});

test(function (a, r = (a?.b.c)``) {
  return r;
});
