class Foo {
  static #x = 1;
  static #self = Foo;
  static test(o, p) {
    return [
      o?.#self[p.#x]?.x,
      o?.#self(p?.#x),
      o?.#self[p?.#x]?.#x,
      o?.[Foo.#x].#x,
    ];
  }
}
