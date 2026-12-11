class A {
  static #value = (function () {
    return this;
  })();
  static #method = function () {
    return this;
  };
}
