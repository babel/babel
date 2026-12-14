class A {
  #x = 1;

  static assign(a, o) {
    (o?.#x) = 4;
    return a.#x;
  }

  static add(a, o) {
    (o?.#x) += 4;
    return a.#x;
  }

  static nullish(a, o) {
    (o?.#x) ??= 4;
    return a.#x;
  }
}

let a = new A();
expect(A.add(a, a)).toBe(5);
expect(A.add(a, null)).toBe(5);
a = new A();
expect(A.assign(a, a)).toBe(4);
a = new A();
expect(A.nullish(a, a)).toBe(1);
