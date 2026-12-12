class Base {
  constructor() {
    this.base = 1;
  }
}

// The body moves into an arrow function: it needs no alias for `super()`,
// which could not be compiled without compiling classes.
class C extends Base {
  constructor(a = 2) {
    super();
    function a() {}
    this.v = typeof a;
  }
}

expect(new C()).toEqual({ base: 1, v: "function" });
