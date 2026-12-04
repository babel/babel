class Foo {
  #x = 0;

  get x() {
    return this.#x;
  }

  assign(value) {
    return (this.#x) = value;
  }

  addAssign(value) {
    return (this.#x) += value;
  }

  nullishAssign(value) {
    return (this.#x) ??= value;
  }

  postfixIncrement() {
    return (this.#x)++;
  }

  prefixDecrement() {
    return --(this.#x);
  }

  arrayPattern(value) {
    [(this.#x)] = [value];
  }

  objectPattern(value) {
    ({ x: (this.#x) } = { x: value });
  }

  forOf(value) {
    for ((this.#x) of [value]);
  }
}

const foo = new Foo();
expect(foo.assign(4)).toBe(4);
expect(foo.x).toBe(4);
expect(foo.addAssign(2)).toBe(6);
expect(foo.x).toBe(6);
expect(foo.nullishAssign(10)).toBe(6);
expect(foo.x).toBe(6);
expect(foo.postfixIncrement()).toBe(6);
expect(foo.x).toBe(7);
expect(foo.prefixDecrement()).toBe(6);
expect(foo.x).toBe(6);
foo.arrayPattern(1);
expect(foo.x).toBe(1);
foo.objectPattern(2);
expect(foo.x).toBe(2);
foo.forOf(3);
expect(foo.x).toBe(3);
