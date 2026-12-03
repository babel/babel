const _excluded = ["a"],
  _excluded2 = ["a"];
function f(o) {
  let i = 0,
    {} = o,
    rest = babelHelpers.objectWithoutProperties(o, _excluded);
  return [i, rest];
}
function g(o) {
  for (let i = 0, {} = o, rest = babelHelpers.objectWithoutProperties(o, _excluded2); i < 1; i++) {
    h(rest);
  }
}
