function f(opts: { arguments: string[] }, ...rest: number[]) {
  return rest;
}

function g(run: typeof eval, b = 1, ...rest: number[]) {
  return rest;
}
