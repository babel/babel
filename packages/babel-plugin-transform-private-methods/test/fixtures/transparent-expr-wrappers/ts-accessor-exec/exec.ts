class C {
  value: any = 1;
  get #x(): any {
    return this.value;
  }
  set #x(v: any) {
    this.value = v;
  }
  #m(...args: any[]) {
    return [this, ...args];
  }

  update() {
    const results = [this.#x!++, ++this.#x!];
    return [...results, this.value];
  }
  assign() {
    (this.#x as any) = 5;
    this.#x! += 1;
    return this.value;
  }
  destructuring() {
    [this.#x!] = [7];
    return this.value;
  }
  tagged() {
    return [this.#m!`a`, (this.#m as any)`b`];
  }
}

const c = new C();
expect(c.update()).toEqual([1, 3, 3]);
expect(c.assign()).toBe(6);
expect(c.destructuring()).toBe(7);
const [a, b] = c.tagged();
expect(a[0]).toBe(c);
expect(a[1]).toEqual(["a"]);
expect(b[0]).toBe(c);
expect(b[1]).toEqual(["b"]);
