// A type annotation does not read the rest parameter
function f(a: typeof b) {
  return [a, arguments.length <= 1 ? 0 : arguments.length - 1];
}
