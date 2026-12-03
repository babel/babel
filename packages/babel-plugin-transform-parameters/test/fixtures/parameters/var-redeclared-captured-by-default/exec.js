// With parameter expressions, a `var` of the body redeclaring a parameter is
// a separate variable: the functions of the parameters see the parameter.
function read(x, y = () => x) {
  var x;
  x = 9;
  return [y(), x];
}
expect(read(3)).toEqual([3, 9]);

function assign(x, y = () => (x = 7)) {
  var x;
  y();
  return x;
}
expect(assign(3)).toBe(3);

function inPattern(x, { y = () => x }) {
  var x;
  x = 9;
  return y();
}
expect(inPattern(3, {})).toBe(3);

// A function of a class field too, not a static field, which is evaluated
// with the parameters
function fields(x, y = class { static s = x; i = x }) {
  var x;
  x = 9;
  return [y.s, new y().i, x];
}
expect(fields(3)).toEqual([3, 3, 9]);

// Without a function capturing the parameter, the declaration is not needed
function direct(x, y = x) {
  var x;
  x = 9;
  return [y, x];
}
expect(direct(3)).toEqual([3, 9]);
