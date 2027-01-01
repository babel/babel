class Foo {
  #f = function () {
    return this;
  };

  static test(o, r = (o.self?.#f)()) {
    return r;
  }

  static testTag(o, r = (o.self?.#f)`x`) {
    return r;
  }
}

const foo = new Foo();
expect(Foo.test({ self: foo })).toBe(foo);
expect(Foo.testTag({ self: foo })).toBe(foo);
expect(() => Foo.test({})).toThrow(TypeError);
