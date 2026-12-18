function f(x = 1) {
  with ({}) var x;
  return x;
}

function g(...[x]) {
  with ({}) label: var x;
  return x;
}

function h(x = 1, ...[y]) {
  with ({}) var x;
  var y = 2;
  return [x, y];
}
