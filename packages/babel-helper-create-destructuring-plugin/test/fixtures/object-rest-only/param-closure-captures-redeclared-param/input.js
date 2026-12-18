function* generator(x, y = r => x, { ...r }) {
  var x;
  x = 9;
  yield [y(), x, r];
}

function conflicting(x, y = () => x, { ...r }, s = r) {
  var x;
  x = 9;
  return [y(), x, s];
}

function notReferences(x, y = r => ({ r: x }).r, { ...r }) {
  return [y(), r];
}
