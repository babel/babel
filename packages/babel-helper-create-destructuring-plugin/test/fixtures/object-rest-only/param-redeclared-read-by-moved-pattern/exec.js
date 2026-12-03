// A class field reads the parameter after the body assigned its redeclaration
function classField(x, { a = class { p = x }, ...r }) {
  var x = 2;
  return new a().p;
}
expect(classField(1, {})).toBe(1);

// With a parameter expression, the redeclaration is a separate binding: the
// pattern assigns the parameter, read by the closure
function assigned(x, y = () => x, { a = (x = 5), ...r }) {
  var x;
  return [y(), x];
}
expect(assigned(1, undefined, {})).toEqual([5, 5]);

// The pattern reads the parameter assigned by the closure
function assignedByClosure(x, y = () => (x = 7), { a = (y(), x), ...r }) {
  var x = 2;
  return [x, a];
}
expect(assignedByClosure(1, undefined, {})).toEqual([2, 7]);

// A later parameter is in its TDZ
function tdz({ a = b, ...r }, b = 1) {
  var b;
  return a;
}
expect(() => tdz({})).toThrow(ReferenceError);
expect(tdz({ a: 2 })).toBe(2);
