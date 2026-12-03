// A type annotation does not read the rest parameter
function f(a: typeof b, ...b: Array<number>) {
  return [a, b.length];
}
