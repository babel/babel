// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

class Base {
  constructor() {
    this.base = true;
  }
}
const key = "computed";

class A extends Base {
  #method() {
    return this;
  }
  static #staticMethod() {
    return this;
  }
  static field = function () {
    return this;
  }();
  [key]() {
    return A.#staticMethod.call();
  }
  method() {
    return this.#method.call();
  }
}

const a = new A();
expect(a.method()).toBeUndefined();
expect(a.computed()).toBeUndefined();
expect(A.field).toBeUndefined();
expect(a.base).toBe(true);
expect(a).toBeInstanceOf(Base);
expect(A.name).toBe("A");
