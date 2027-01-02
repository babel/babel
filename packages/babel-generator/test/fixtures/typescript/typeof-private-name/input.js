class C {
  #a = 1;
  a: typeof this.#a = 1;
  method(c: C): typeof c.b.#a.toFixed {}
}
