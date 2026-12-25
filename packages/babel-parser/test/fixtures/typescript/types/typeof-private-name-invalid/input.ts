declare const a: any;
type T = typeof a.#a;

function f(x: typeof a.#b) {}
