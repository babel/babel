function f(x = 1) {
  with ({}) var x;
  return x;
}

function g(...[x]) {
  with ({}) label: var x;
  return x;
}
