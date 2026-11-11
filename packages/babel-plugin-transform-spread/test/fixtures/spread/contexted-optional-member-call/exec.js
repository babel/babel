const b = {
  c() {
    return this;
  },
  m() {
    return b;
  },
};
const a = {
  b() {
    return this;
  },
  d: b,
};
const args = [1, 2];

expect((a?.b)(...args)).toBe(a);
expect((a?.d.c)(...args)).toBe(b);
expect((a.d?.["c"])(...args)).toBe(b);
expect((a?.d?.m().c)(...args)).toBe(b);
expect((a.d.m?.().c)(...args)).toBe(b);

let getterReads = 0;
const withGetter = {
  get d() {
    getterReads++;
    return b;
  },
};
expect((withGetter?.d.c)(...args)).toBe(b);
expect(getterReads).toBe(1);

const nil = null;
expect(() => (nil?.b)(...args)).toThrow(TypeError);

// A nullish `nil` ends the chain: the arguments are evaluated before the call
// throws. A nullish `nil.d` throws before the arguments are evaluated.
const log = [];
const f = () => (log.push("f"), args);
expect(() => (nil?.d.c)(...f())).toThrow(TypeError);
expect(() => (nil?.d?.m().c)(...f())).toThrow(TypeError);
expect(log).toEqual(["f", "f"]);
expect(() => ({ d: nil }?.d.c)(...f())).toThrow(TypeError);
expect(() => ({ d: {} }?.d.m?.().c)(...f())).toThrow(TypeError);
expect(log).toEqual(["f", "f", "f"]);

class Base {
  m() {
    return b;
  }
}
class Derived extends Base {
  test() {
    return (super.m?.().c)(...f());
  }
}
expect(new Derived().test()).toBe(b);
