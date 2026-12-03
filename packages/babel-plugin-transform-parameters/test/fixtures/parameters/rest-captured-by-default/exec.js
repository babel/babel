// With parameter expressions, a `var` of the body redeclaring the rest
// parameter is a separate variable: the functions of the parameters see the
// parameter.
function read(y = () => x, ...x) {
  var x;
  x = 9;
  return [y(), x];
}
expect(read(undefined, 2)).toEqual([[2], 9]);

function initialized(y = () => x, ...x) {
  var x = 9;
  return [y(), x];
}
expect(initialized(undefined, 2)).toEqual([[2], 9]);

function inPattern({ y = () => x }, ...x) {
  var x;
  x = 9;
  return [y(), x];
}
expect(inPattern({}, 2)).toEqual([[2], 9]);

function field(C = class { p = x }, ...x) {
  var x = 9;
  return [new C().p, x];
}
expect(field(undefined, 2)).toEqual([[2], 9]);

function forOf(y = () => x, ...x) {
  for (var x of [9]);
  return [y(), x];
}
expect(forOf(undefined, 2)).toEqual([[2], 9]);

// The other parameters redeclared in the body are collected a second time
function other(a = 1, y = () => x, ...x) {
  if (a) var a;
  var x = 9;
  return [a, y(), x];
}
expect(other(undefined, undefined, 2)).toEqual([1, [2], 9]);

// The rest parameter is initialized before the function wrapping the body
function* generator(y = () => x, ...x) {
  yield y();
}
expect([...generator(undefined, 1, 2)]).toEqual([[1, 2]]);

function wrapped(a, y = () => x, ...x) {
  var a = 3;
  return [y(), a];
}
expect(wrapped(1, undefined, 2)).toEqual([[2], 3]);

function pattern(a, y = () => b, ...[b]) {
  var a = 3;
  return [y(), a];
}
expect(pattern(1, undefined, 2)).toEqual([2, 3]);

// A rest parameter named `arguments` is renamed with the declarations of the
// body redeclaring it
function named(y = () => arguments, ...arguments) {
  var arguments;
  return [y(), arguments];
}
expect(named(undefined, 1, 2)).toEqual([[1, 2], [1, 2]]);

// Without a function capturing the parameter, they are the same variable
function direct(y = 1, ...x) {
  var x = 9;
  return [y, x];
}
expect(direct(undefined, 2)).toEqual([1, 9]);
