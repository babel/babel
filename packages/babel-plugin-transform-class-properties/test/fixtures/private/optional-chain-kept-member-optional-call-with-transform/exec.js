class Foo {
  static #x = 1;

  static test(o) {
    return o?.getFoo().get?.().#x;
  }

  static run() {
    expect(Foo.test(null)).toBe(undefined);
    expect(Foo.test(undefined)).toBe(undefined);
    expect(Foo.test({ getFoo: () => ({ get: null }) })).toBe(undefined);

    let receiver;
    const foo = {
      get() {
        receiver = this;
        return Foo;
      },
    };
    expect(Foo.test({ getFoo: () => foo })).toBe(1);
    expect(receiver).toBe(foo);
  }
}

Foo.run();
