const dec = () => {};
class Foo {
  @dec #x() {}

  bar() {
    ({ x: this.#x = 1 } = this.baz);
  }
}
