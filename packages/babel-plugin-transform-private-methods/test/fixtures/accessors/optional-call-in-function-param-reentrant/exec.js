// The temporary variables of a private optional call in a parameter default
// must not be shared between calls: here the getter of `#c` calls `f` again
// after the receiver `a.b` has been memoised, and before it is used as `this`.
let depth = 0;

class A {
  get #c() {
    if (depth++ === 0) expect(A.f({ b: y })).toBe(y);
    return function () {
      return this;
    };
  }

  static f(a, r = a.b.#c?.()) {
    return r;
  }
}

const x = new A();
const y = new A();
expect(A.f({ b: x })).toBe(x);
expect(depth).toBe(2);
