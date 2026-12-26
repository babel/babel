class A {
  #x = 0;

  static set(obj) {
    (obj?.#x) = 1;
    return obj;
  }
  static add(obj) {
    (obj?.#x) += 2;
    return obj;
  }
  static get(obj) {
    return obj.#x;
  }
}

const a = new A();
expect(A.get(A.set(a))).toBe(1);
expect(A.get(A.add(a))).toBe(3);
expect(() => A.set(null)).toThrow(TypeError);
expect(() => A.add(undefined)).toThrow(TypeError);
