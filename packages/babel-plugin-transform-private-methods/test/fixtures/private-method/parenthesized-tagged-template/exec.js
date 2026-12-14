class Foo {
  #tag() {
    return this;
  }

  test() {
    return (this.#tag)`tagged template`;
  }
}

const foo = new Foo();
expect(foo.test()).toBe(foo);
