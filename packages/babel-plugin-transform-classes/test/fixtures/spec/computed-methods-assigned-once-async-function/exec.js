// The assignment runs again while the class is defined: the key must keep the
// value it had when it was evaluated.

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
