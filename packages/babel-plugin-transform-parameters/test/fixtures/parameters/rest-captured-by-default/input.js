function read(y = () => x, ...x) {
  var x;
  x = 9;
  return [y(), x];
}

function direct(y = 1, ...x) {
  var x = 9;
  return [y, x];
}
