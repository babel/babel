class Foo {
  static #x = 1;
  static #self = Foo;
  static self = Foo;

  static test(o, deep, x) {
    x = o?.Foo.#x;
    x = o?.Foo.#x.toString();
    x = deep?.very.o?.Foo.#x;
    x = o?.Foo.#self?.self.#x;
    x += o?.Foo.#x;
    x ??= o?.Foo.#x;
  }
}
