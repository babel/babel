const dec = () => {};
class Foo {
  @dec #x() {}

  bar() {
    for (this.#x in this.baz);
  }
}
