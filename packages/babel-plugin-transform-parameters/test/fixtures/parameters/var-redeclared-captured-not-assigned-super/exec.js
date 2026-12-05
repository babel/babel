// The body never assigns the variable redeclaring the parameter: it is not
// moved into a function, whose `super` could not be compiled without
// compiling classes.
class A {
  constructor() {
    this.base = 1;
  }
  m() {
    return 1;
  }
}
class B extends A {
  constructor(x, y = () => x) {
    var x;
    super();
    this.v = [y(), x];
  }
  m(x, y = () => x) {
    var x;
    return [y(), x, super.m()];
  }
}
const b = new B(3);
expect(b.v).toEqual([3, 3]);
expect(b.base).toBe(1);
expect(b.m(3)).toEqual([3, 3, 1]);
