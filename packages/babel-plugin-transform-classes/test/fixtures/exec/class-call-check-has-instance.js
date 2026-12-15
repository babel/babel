class A {}
Object.defineProperty(A, Symbol.hasInstance, {
  value(obj) {
    if (this === A) return false;
    return Function.prototype[Symbol.hasInstance].call(this, obj);
  },
});
class B extends A {}
class C extends B {}
class D extends B {}

expect(() => new A()).not.toThrow();
expect(new C() instanceof D).toBe(false);
expect(new C() instanceof B).toBe(true);
expect(new C() instanceof A).toBe(false);
expect(() => A()).toThrow("Cannot call a class as a function");

class E {
  static [Symbol.hasInstance]() {
    return true;
  }
}
expect(() => E.call({})).toThrow("Cannot call a class as a function");

class F {
  static get [Symbol.hasInstance]() {
    throw new Error("Unexpected access");
  }
}
expect(() => new F()).not.toThrow();
