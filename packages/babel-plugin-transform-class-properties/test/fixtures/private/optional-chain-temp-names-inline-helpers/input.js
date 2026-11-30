class Foo {
  #x;

  static test(o, fn) {
    o.#x?.a;
    o.#x?.b();
    o.#x.c?.d?.();
    (o.#x?.e)();
    fn()?.f.#x?.g.h();
  }
}
