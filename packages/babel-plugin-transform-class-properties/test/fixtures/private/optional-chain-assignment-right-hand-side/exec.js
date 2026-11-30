class Foo {
  static #x = 1;
  static #self = Foo;
  static self = Foo;

  static test() {
    const o = { Foo: Foo };
    const deep = { very: { o } };
    let x;

    x = o?.Foo.#x;
    expect(x).toBe(1);
    x = o?.Foo.#x.toString();
    expect(x).toBe("1");
    x = deep?.very.o?.Foo.#x;
    expect(x).toBe(1);
    x = o?.Foo.#self?.self.#x;
    expect(x).toBe(1);
    x += o?.Foo.#x;
    expect(x).toBe(2);
    x = null;
    x ??= o?.Foo.#x;
    expect(x).toBe(1);

    x = null?.Foo.#x;
    expect(x).toBe(undefined);

    expect(Foo.#x).toBe(1);
  }
}

Foo.test();
