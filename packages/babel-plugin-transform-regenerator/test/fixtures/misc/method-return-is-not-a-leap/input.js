function* gen(obj) {
  let x, y;
  for ([x = { m() { return 1; } }] in obj) yield x.m();
  [y = class { static { this.s = 2; } m() { return 3; } }] = [];
  yield y.s + new y().m();
}
