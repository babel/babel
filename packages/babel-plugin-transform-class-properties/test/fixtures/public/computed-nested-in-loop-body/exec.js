// Classes in switch cases, in the heads of nested loops and in catch
// parameters are evaluated once per iteration of the outer loop. The instances
// are created after the loop, when the keys and the heritages of an iteration
// could have been replaced by the ones of the next iteration.
const bases = [class { base() { return 0; } }, class { base() { return 1; } }];
const mixin = Base => class extends Base {};
const classes = [];
for (let i = 0; i < 2; i++) {
  class A extends mixin(bases[i]) {
    ["a" + i] = i;
  }
  classes.push(A);
  switch (i) {
    default:
      class B extends mixin(bases[i]) {
        ["b" + i] = i;
      }
      classes.push(B);
  }
  switch (i) {
    default: {
      class C extends mixin(bases[i]) {
        ["c" + i] = i;
      }
      classes.push(C);
    }
  }
  for (const D of [
    class extends mixin(bases[i]) {
      ["d" + i] = i;
    },
  ]) {
    classes.push(D);
  }
  try {
    throw {};
  } catch ({
    E = class extends mixin(bases[i]) {
      ["e" + i] = i;
    },
  }) {
    classes.push(E);
  }
}

expect(
  classes.map(C => {
    const instance = new C();
    return [Object.keys(instance).join(), instance.base()];
  }),
).toEqual([
  ["a0", 0],
  ["b0", 0],
  ["c0", 0],
  ["d0", 0],
  ["e0", 0],
  ["a1", 1],
  ["b1", 1],
  ["c1", 1],
  ["d1", 1],
  ["e1", 1],
]);
