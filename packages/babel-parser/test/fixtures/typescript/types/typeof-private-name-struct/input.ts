struct S<T extends typeof S.#s = typeof S.#s>
  extends Base<typeof S.#s>
{
  static #s = 1;
  #a = 1;
  method(s: S): typeof s.#a {}
}

type T = typeof a.#a;
