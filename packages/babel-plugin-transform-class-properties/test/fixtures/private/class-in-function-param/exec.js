var k = "k";

function f(C = class { #x = 1; static y = 2; static [k] = 3; get() { return this.#x; } }) {
  return [new C().get(), C.y, C.k];
}

const g = (C = class { static #x = 1; static get() { return C.#x; } }) => C.get();

const o = {
  m(...[C = class { #x = 1; get() { return this.#x; } }]) {
    return new C().get();
  },
};

expect(f()).toEqual([1, 2, 3]);
expect(g()).toBe(1);
expect(o.m()).toBe(1);
