class Foo {
  #o = {
    x: 1,
    m() {
      return this;
    },
  };

  get o() {
    return this.#o;
  }

  delete(o) {
    return delete (o?.#o.x);
  }

  optionalCall(o) {
    return (o?.#o.m)?.();
  }
}

const foo = new Foo();
expect(foo.optionalCall(foo)).toBe(foo.o);
expect(foo.optionalCall(null)).toBe(undefined);
expect(foo.delete(null)).toBe(true);
expect(foo.delete(foo)).toBe(true);
expect(foo.o).not.toHaveProperty("x");
