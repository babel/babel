// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

const frozen = Object.freeze({});
let receiver = null;

class A {
  static {
    receiver = (function () { return this; })();
  }
  static {
    function f() { return this; }
    this.receiver = f();
  }
}

expect(receiver).toBeUndefined();
expect(A.receiver).toBeUndefined();

expect(() => {
  class B { static { frozen.x = 1; } }
}).toThrow(TypeError);
expect(() => {
  class B { static { this.name = "b"; } }
}).toThrow(TypeError);
expect(() => {
  class B { static { undeclaredVariable = 1; } }
}).toThrow(ReferenceError);
