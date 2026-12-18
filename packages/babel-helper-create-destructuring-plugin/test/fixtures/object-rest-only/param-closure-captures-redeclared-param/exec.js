// A parameter moved into the body with the lowered pattern keeps seeing the
// parameter that the body redeclares, not the variable of the body.
function* generator(x, y = r => x, { ...r }) {
  var x;
  x = 9;
  yield [y(), x, r];
}
expect(generator(3, undefined, { q: 1 }).next().value).toEqual([3, 9, { q: 1 }]);

function conflicting(x, y = () => x, { ...r }, s = r) {
  var x;
  x = 9;
  return [y(), x, s];
}
expect(conflicting(3, undefined, { q: 1 })).toEqual([3, 9, { q: 1 }]);

function inLowered(x, { y = () => x, ...r }) {
  var x;
  x = 9;
  return [y(), x];
}
expect(inLowered(3, {})).toEqual([3, 9]);

function restPattern(y = () => z, { ...r }, ...[z]) {
  var z;
  z = 5;
  return [y(), z];
}
expect(restPattern(undefined, {}, 2)).toEqual([2, 5]);

function chained(b0, k = () => [b0, c], { a = b, ...r }, b, c = b) {
  var b0;
  b0 = 4;
  return k();
}
expect(chained(7, undefined, { a: 1 }, 2)).toEqual([7, 2]);

// A name of the function of the default value, a property key or a label is
// not a reference to the lowered binding: the parameter stays in the list.
function notReferences(x, y = r => ({ r: x }).r, { ...r }) {
  r: {
    break r;
  }
  return [y(), y.length, r];
}
expect(notReferences(3, undefined, { q: 1 })).toEqual([3, 1, { q: 1 }]);
expect(notReferences.length).toBe(1);
