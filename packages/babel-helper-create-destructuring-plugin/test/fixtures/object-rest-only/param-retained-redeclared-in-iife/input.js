function* f({ x }, { ...y }) {
  var x;
  return [x, y];
}

function g({ x }, { ...r }, b = w) {
  var x;
  var w = "inner";
  return [x, r, b];
}
