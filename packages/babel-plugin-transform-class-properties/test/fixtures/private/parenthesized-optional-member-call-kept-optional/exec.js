const log = [];

class Foo {
  #b;
  constructor(b) {
    this.#b = b;
  }
  static call(o) {
    return (o?.#b?.m)(log.push("call"));
  }
  static member(o) {
    return (o?.#b?.m.n)(log.push("member"));
  }
  static tag(o) {
    return (o?.#b?.m)`${log.push("tag")}`;
  }
}

// The callee short-circuits, so the arguments are evaluated before the call
// throws.
expect(() => Foo.call(new Foo(null))).toThrow(TypeError);
expect(() => Foo.member(new Foo(null))).toThrow(TypeError);
expect(() => Foo.tag(new Foo(null))).toThrow(TypeError);
expect(log).toEqual(["call", "member", "tag"]);

const m = function () {
  return this;
};
m.n = function () {
  return this;
};
const b = { m };
expect(Foo.call(new Foo(b))).toBe(b);
expect(Foo.member(new Foo(b))).toBe(m);
expect(Foo.tag(new Foo(b))).toBe(b);
