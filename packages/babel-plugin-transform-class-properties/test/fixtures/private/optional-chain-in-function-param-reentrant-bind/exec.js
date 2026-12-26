// `(o?.#a.b)()` memoises the receiver `o.#a` that `b` is bound to, even
// though the base `o` is static. The temporary variable must not be shared
// between calls: here the getter of `b` calls `f` again after `o.#a` has been
// memoised, and before it is bound.
let depth = 0;

class Foo {
  #a = {
    get b() {
      if (depth++ === 0) Foo.f(new Foo());
      return function () {
        return this;
      };
    },
  };

  static f(o, r = (o?.#a.b)()) {
    return r;
  }

  static run() {
    const foo = new Foo();
    expect(Foo.f(foo)).toBe(foo.#a);
    expect(depth).toBe(2);
  }
}

Foo.run();
