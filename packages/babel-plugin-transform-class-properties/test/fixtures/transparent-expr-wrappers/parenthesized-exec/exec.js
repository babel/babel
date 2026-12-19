class C {
  #x = 1;
  #tag = function (...args) {
    return [this, ...args];
  };

  update() {
    const results = [(this.#x)++, ++(this.#x)];
    return [...results, this.#x];
  }
  assign() {
    (this.#x) = 5;
    ((this.#x)) += 1;
    return this.#x;
  }
  destructuring() {
    [(this.#x)] = [7];
    return this.#x;
  }
  forOf() {
    for ((this.#x) of [8]);
    return this.#x;
  }
  tagged() {
    return (this.#tag)`a`;
  }
}

const c = new C();
expect(c.update()).toEqual([1, 3, 3]);
expect(c.assign()).toBe(6);
expect(c.destructuring()).toBe(7);
expect(c.forOf()).toBe(8);
expect(c.tagged()[0]).toBe(c);
