class Foo {
  #m() {
    return this;
  }

  call(o) {
    return (o?.#m)();
  }

  tag(o) {
    return (o?.#m)`tagged template`;
  }
}

const foo = new Foo();
expect(foo.call(foo)).toBe(foo);
expect(foo.tag(foo)).toBe(foo);
