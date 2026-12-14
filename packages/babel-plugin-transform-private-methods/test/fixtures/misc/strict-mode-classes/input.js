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
