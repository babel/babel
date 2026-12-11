// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

class A {
  static #value = (function () { return this; })();
  static #method = function () { return this; };

  static test() {
    expect(A.#value).toBeUndefined();
    expect((0, A.#method)()).toBeUndefined();
  }
}

A.test();
