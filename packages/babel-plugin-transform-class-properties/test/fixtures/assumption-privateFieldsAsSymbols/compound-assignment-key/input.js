class Foo {
  #x = 1;

  test(other) {
    this.#x ??= 2;
    this.#x &&= 3;
    this.#x **= 2;
    other.#x **= 2;
  }
}
