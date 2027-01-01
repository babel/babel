@(C => class Sub extends C {})
class C {
  @(v => v) static accessor #x = 42;

  static read() {
    return this.#x;
  }

  static write(v) {
    this.#x = v;
  }
}

expect(C.read()).toBe(42);
C.write(43);
expect(C.read()).toBe(43);
