// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

const frozen = Object.freeze({});
const receivers = [];

class A {
  [(receivers.push((function () { return this; })()), "a")] = 1;
  static [(receivers.push((function () { return this; })()), "b")] = 2;
  [(receivers.push((function () { return this; })()), "c")]() {}
}

expect(receivers).toEqual([undefined, undefined, undefined]);
expect(new A().a).toBe(1);
expect(A.b).toBe(2);

expect(() => {
  class B { [(undeclaredVariable = 1)] = 1; }
}).toThrow(ReferenceError);
expect(() => {
  class B { static [(frozen.x = 1)] = 1; }
}).toThrow(TypeError);

// The keys still use the enclosing function
function f() {
  class B { [(this.key = arguments[0])] = 1; }
  return new B();
}
const receiver = {};
expect(f.call(receiver, "k").k).toBe(1);
expect(receiver.key).toBe("k");

// yield and await in the computed key of a nested method
function* gen() {
  class B { [({ [yield "m"]() {} }, "k")] = 1; }
  return new B().k;
}
const iterator = gen();
expect(iterator.next().value).toBe("m");
expect(iterator.next("m")).toEqual({ value: 1, done: true });
