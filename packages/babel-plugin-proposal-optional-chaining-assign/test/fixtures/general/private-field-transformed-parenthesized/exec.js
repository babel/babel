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
// `(o?.#x) += 4` throws when `o` is nullish, like `(o?.x) += 4`
expect(() => A.add(a, null)).toThrow(TypeError);
a = new A();
expect(A.assign(a, a)).toBe(4);
a = new A();
expect(A.nullish(a, a)).toBe(1);
