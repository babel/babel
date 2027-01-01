let log = [];

class Foo {
  static #x = 1;
  static #getNull = null;
  static #getSelf = function (v) {
    log.push(v);
    return {
      fn(w) {
        log.push(w);
        return Foo;
      },
      self() {
        return this;
      },
    };
  };

  static nullish(o, q = o?.#getNull?.(1).fn(2).#x) {
    return q;
  }

  static continued(o, q = o?.#getSelf?.(1).fn(2).#x) {
    return q;
  }

  static parenthesizedCall(o, q = (o.#getSelf?.(1).self)()) {
    return q;
  }

  static deleteProperty(o, q = delete o.#getNull?.(1).fn) {
    return q;
  }

  static run() {
    expect(Foo.nullish(Foo)).toBe(undefined);
    expect(Foo.nullish(null)).toBe(undefined);
    expect(log).toEqual([]);

    expect(Foo.continued(Foo)).toBe(1);
    expect(Foo.continued(null)).toBe(undefined);
    expect(log).toEqual([1, 2]);

    log = [];
    expect(Foo.parenthesizedCall(Foo)).toEqual(
      expect.objectContaining({ fn: expect.any(Function) }),
    );
    expect(log).toEqual([1]);

    expect(Foo.deleteProperty(Foo)).toBe(true);
  }
}

Foo.run();
