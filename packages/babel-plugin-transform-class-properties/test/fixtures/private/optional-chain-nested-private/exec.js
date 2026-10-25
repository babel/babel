class Foo {
  static #x = 1;
  static #self = Foo;
  static test(o, p) {
    return [
      o?.#self[p.#x]?.x,
      o?.#self[p?.#x]?.#x,
      o?.[Foo.#x].#x,
    ];
  }
}

Foo[1] = Foo;
expect(Foo.test(Foo, Foo)).toEqual([undefined, 1, 1]);
expect(Foo.test(null, Foo)).toEqual([undefined, undefined, undefined]);
expect(() => Foo.test(Foo, null)).toThrow(TypeError);
