// The assignment runs again while the class is defined: the key must keep the
// value it had when it was evaluated.

var outer;
function reentrant(value) {
  outer = value;
  class A {
    [outer]() {}
    [value && (reentrant(0), "key")]() {}
  }
  return A;
}
expect(Object.getOwnPropertyNames(reentrant(1).prototype)).toEqual([
  "1",
  "constructor",
  "key",
]);

var outerClosure;
function reentrantClosure(value) {
  outerClosure = value;
  return () => class {
    [outerClosure]() {}
    [value && (reentrantClosure(0), "key")]() {}
  };
}
expect(Object.getOwnPropertyNames(reentrantClosure(1)().prototype)).toEqual([
  "1",
  "constructor",
  "key",
]);

function* generator() {
  var key;
  for (const value of ["a", "b"]) {
    key = value;
    yield () => class {
      [key]() {}
      [(iterator.next(), "key")]() {}
    };
  }
}
var iterator = generator();
expect(Object.getOwnPropertyNames(iterator.next().value().prototype)).toEqual([
  "constructor",
  "a",
  "key",
]);

var outerAsync;
async function suspended(value) {
  outerAsync = value;
  class A {
    [outerAsync]() {}
    [await "key"]() {}
  }
  return A;
}
return Promise.all([suspended("a"), suspended("b")]).then(classes => {
  expect(
    classes.map(Class => Object.getOwnPropertyNames(Class.prototype)),
  ).toEqual([
    ["constructor", "a", "key"],
    ["constructor", "b", "key"],
  ]);
});
