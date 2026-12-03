function read(x, y = () => x) {
  var x;
  x = 9;
  return [y(), x];
}

function direct(x, y = x) {
  var x;
  x = 9;
  return [y, x];
}
