// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

const frozen = Object.freeze({});

class A {
  static value = (function () { return this; })();
  static method = function () { return this; };
  static arrow = () => { undeclaredVariable = 1; };
  static concise = object => (object.x = 1);
  static nonSimple = function (a = 1) { return this; };
  static evaluated = (eval("var leaked = 1"), typeof leaked);
}

expect(A.value).toBeUndefined();
expect((0, A.method)()).toBeUndefined();
expect(() => A.arrow()).toThrow(ReferenceError);
expect(() => A.concise(frozen)).toThrow(TypeError);
expect((0, A.nonSimple)()).toBeUndefined();
expect(A.evaluated).toBe("undefined");

expect(() => {
  class B { static x = (frozen.x = 1); }
}).toThrow(TypeError);
expect(() => {
  class B { static x = delete Object.prototype; }
}).toThrow(TypeError);
expect(() => {
  // The computed key is not in the strict method
  class B { static x = { [(frozen.x = 1)]() { "use strict"; } }; }
}).toThrow(TypeError);
