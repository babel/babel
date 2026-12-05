function f(y = () => b, ...{ ...b }) {
  return [y(), b];
}
