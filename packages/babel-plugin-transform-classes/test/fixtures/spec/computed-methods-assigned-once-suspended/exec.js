// A function called immediately can be suspended while the class is defined:
// the next call assigns the key again. Block scoping is not enabled, since it
// would move the loop bodies to functions.

let asyncKey;
const pending = [];
for (const value of ["a", "b"]) {
  pending.push(
    (async () => {
      asyncKey = value;
      class A {
        [asyncKey]() {}
        [await "key"]() {}
      }
      return Object.getOwnPropertyNames(A.prototype);
    })(),
  );
}

let generatorKey;
const iterators = [];
for (const value of ["a", "b"]) {
  const iterator = (function* () {
    "use strict";
    generatorKey = value;
    class A {
      [generatorKey]() {}
      [yield]() {}
    }
    return Object.getOwnPropertyNames(A.prototype);
  })();
  iterator.next();
  iterators.push(iterator);
}
expect(iterators.map(iterator => iterator.next("key").value)).toEqual([
  ["constructor", "a", "key"],
  ["constructor", "b", "key"],
]);

return Promise.all(pending).then(names => {
  expect(names).toEqual([
    ["constructor", "a", "key"],
    ["constructor", "b", "key"],
  ]);
});
