function f(o) {
  let i = 0, { a, ...rest } = o;
  return [i, rest];
}

function g(o) {
  for (let i = 0, { a, ...rest } = o; i < 1; i++) {
    h(rest);
  }
}
