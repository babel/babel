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
