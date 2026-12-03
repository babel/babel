function f(a = 1, ...[b]) {
  label: var a;
  var b = 2;
  return [a, b];
}

function g(a = 1, ...[b]) {
  if (b) var a;
  var b = 2;
  return [a, b];
}

// The parameters redeclared in the body are collected for the rest parameter,
// then for the other parameters
expect(f()).toEqual([1, 2]);
expect(f(5, 6)).toEqual([5, 2]);
expect(g()).toEqual([1, 2]);
expect(g(5, 6)).toEqual([5, 2]);
