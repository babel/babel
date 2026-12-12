class Foo {
  static #tag = function () {
    return this;
  };

  static test(o) {
    return [(o?.#tag)`x`, (o?.Foo.#tag)`x`];
  }
}

Foo.Foo = Foo;
expect(Foo.test(Foo)).toEqual([Foo, Foo]);
expect(() => Foo.test(null)).toThrow(TypeError);
