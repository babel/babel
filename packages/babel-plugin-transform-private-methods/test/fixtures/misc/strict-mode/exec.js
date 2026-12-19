// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

let evaluated = false;

class A {
  #method() {
    return this;
  }
  static #staticMethod() {
    return this;
  }
  #callee() {
    return arguments.callee;
  }
  #write() {
    undeclaredVariable = 1;
  }

  // Non-simple parameters
  #defaults(a = (function () { return this; })(), b) {
    return [this, a, arguments.length];
  }
  *#generator(a = (evaluated = true)) {
    yield this;
  }
  async #async(...args) {
    return this;
  }
  #length(a, [b], c = 1, d) {}

  get #getter() {
    return (function () { return this; })();
  }
  set #setter(value) {
    value.x = 1;
  }
  set #pattern([value]) {
    value.x = 1;
  }

  static test() {
    const a = new A();
    const frozen = Object.freeze({});

    expect(a.#method.call(1)).toBe(1);
    expect(a.#method.call(undefined)).toBeUndefined();
    expect((0, A.#staticMethod)()).toBeUndefined();
    expect(() => a.#callee()).toThrow(TypeError);
    expect(() => a.#write()).toThrow(ReferenceError);

    expect(a.#defaults.call(1, undefined, 2)).toEqual([1, undefined, 2]);
    expect(a.#defaults === a.#defaults).toBe(true);
    expect(a.#defaults.length).toBe(0);
    expect(a.#length.length).toBe(2);
    const iterator = a.#generator.call(2);
    expect(evaluated).toBe(true);
    expect(iterator.next()).toEqual({ value: 2, done: false });

    expect(a.#getter).toBeUndefined();
    expect(() => { a.#setter = frozen; }).toThrow(TypeError);
    expect(() => { a.#pattern = [frozen]; }).toThrow(TypeError);

    return a.#async.call(3).then(value => {
      expect(value).toBe(3);
    });
  }
}

return A.test();
