var bases = [
  class { m() { return "a"; } },
  class { m() { return "b"; } },
];
var classes = [];

// The heritage memoised in the loop body is a new variable in each iteration
for (var i = 0; i < 2; i++) {
  class C extends bases[i] {
    [String(i)] = 1;
    m() { return super.m(); }
  }
  classes.push(C);
}

// The heritage memoised once is not copied again
var mixin = B => class extends B {};
class D extends mixin(bases[0]) {
  [String(2)] = 1;
  m() { return super.m(); }
}
classes.push(D);

// A variable written by the user can be shadowed in the methods
var B;
B = bases[1];
class E extends B {
  m() { var B = null; return super.m(); }
}
classes.push(E);

expect(classes.map(C => new C().m())).toEqual(["a", "b", "a", "b"]);
