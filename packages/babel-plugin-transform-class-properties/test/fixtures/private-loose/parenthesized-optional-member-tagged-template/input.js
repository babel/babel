class Foo {
  static #tag = function () {
    return this;
  };

  static test(o) {
    return [(o?.#tag)`x`, (o?.Foo.#tag)`x`];
  }
}
