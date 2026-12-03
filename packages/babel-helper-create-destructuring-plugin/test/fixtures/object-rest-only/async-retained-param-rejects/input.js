async function f({ a }, { ...v }, b = w) {
  var w = 1;
  return [a, v, b];
}
