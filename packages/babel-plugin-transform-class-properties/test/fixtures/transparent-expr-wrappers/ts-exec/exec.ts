class C {
  #x: any = 1;
  static #s: any = 1;
  #tag: any = function (this: C, ...args: any[]) {
    return [this, ...args];
  };

  update() {
    const results = [this.#x!++, ++this.#x!, (this.#x as number)--];
    return [...results, this.#x];
  }
  assign() {
    const result = ((this.#x as any) = 5);
    return [result, this.#x];
  }
  compound() {
    this.#x = 1;
    this.#x! += 5;
    (<number>this.#x) *= 2;
    return this.#x;
  }
  logical() {
    this.#x = null;
    this.#x! ??= 3;
    (this.#x satisfies number) &&= 4;
    this.#x! ||= 5;
    return this.#x;
  }
  destructuring() {
    const results = [];
    [this.#x!] = [1];
    results.push(this.#x);
    [(this.#x as any) = 2] = [];
    results.push(this.#x);
    [...this.#x!] = [3];
    results.push(this.#x);
    ({ a: this.#x! } = { a: 4 });
    results.push(this.#x);
    ({ a: (this.#x as any) = 5 } = {} as any);
    results.push(this.#x);
    ({ ...this.#x! } = { a: 6 });
    results.push(this.#x);
    return results;
  }
  forX() {
    const results = [];
    for (this.#x! of [1]) results.push(this.#x);
    for ((this.#x as any) in { a: 2 }) results.push(this.#x);
    return results;
  }
  tagged() {
    return [this.#tag!`a`, (this.#tag as any)`b`];
  }
  static staticUpdate() {
    C.#s!++;
    (C.#s as number) += 2;
    return C.#s;
  }
}

const c = new C();
expect(c.update()).toEqual([1, 3, 3, 2]);
expect(c.assign()).toEqual([5, 5]);
expect(c.compound()).toBe(12);
expect(c.logical()).toBe(4);
expect(c.destructuring()).toEqual([1, 2, [3], 4, 5, { a: 6 }]);
expect(c.forX()).toEqual([1, "a"]);
const [a, b] = c.tagged();
expect(a[0]).toBe(c);
expect(a[1]).toEqual(["a"]);
expect(b[0]).toBe(c);
expect(b[1]).toEqual(["b"]);
expect(C.staticUpdate()).toBe(4);
