class C {
  a: typeof this.#a = 1;
  #a = 1;
  #m<T>(x: T) { return x; }
  b: C;
  method(c: C): typeof c.#a {
    let x: typeof c.b.#a;
    let y: typeof c.#m<string>;
    let z: typeof this.#a.toFixed;
    const arrow = (c: C): typeof c.#a => 1;
    class Nested {
      #b = c.#a;
      nested(n: Nested): typeof n.#b | typeof c.#a {}
    }
    return 1;
  }
}

class Base<T> {}
class Header<T extends typeof Header.#s = typeof Header.#s>
  extends Base<typeof Header.#s>
  implements I<typeof Header.#s>
{
  static #s = 1;
}

class Undeclared {
  // tsc reports it in the type checker
  method(c: C): typeof c.#b {}
}
