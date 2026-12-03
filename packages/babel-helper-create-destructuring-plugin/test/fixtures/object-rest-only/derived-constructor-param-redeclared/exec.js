// The default value reads a parameter that the body redeclares: the body moves
// into an arrow function, which needs no alias for `super()`.
class Base {
  constructor() {
    this.base = 1;
  }
}
class C extends Base {
  constructor(b, { a = b, ...z }) {
    super();
    var b = "bv";
    this.v = [a, b, z];
  }
}
expect(new C(0, { q: 1 })).toEqual({ base: 1, v: [0, "bv", { q: 1 }] });

// A function declaration is initialized before the parameters are destructured
function f(b, { a = b, ...z }) {
  function b() {}
  return [a, typeof b, z];
}
expect(f(0, { q: 1 })).toEqual([0, "function", { q: 1 }]);

// So does the body redeclaring a lowered binding with a function
class D extends Base {
  constructor({ p, ...z }) {
    super();
    function z() {}
    this.v = [p, typeof z];
  }
}
expect(new D({ p: 1 })).toEqual({ base: 1, v: [1, "function"] });
