const dec = () => {};
class Foo {
  @dec #x() {}

  bar() {
    [this.#x = 1] = this.baz;
  }
}
