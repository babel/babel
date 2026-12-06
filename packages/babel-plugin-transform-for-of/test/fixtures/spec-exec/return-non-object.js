// When the loop exits early, IteratorClose must throw a TypeError if
// iterator.return() returns a non-object (ECMA-262 IteratorClose).
// If the loop body threw, its error wins over that TypeError.

function makeIterable(returnValue) {
  const iterable = {
    returnCalls: 0,
    [Symbol.iterator]() {
      return {
        next: () => ({ done: false, value: 1 }),
        return: () => {
          iterable.returnCalls++;
          return returnValue;
        },
      };
    },
  };
  return iterable;
}

for (const returnValue of [undefined, null, 0, "", true, Symbol()]) {
  const iterable = makeIterable(returnValue);
  expect(() => {
    for (const x of iterable) break;
  }).toThrow(TypeError);
  expect(iterable.returnCalls).toBe(1);

  const iterable2 = makeIterable(returnValue);
  expect(() => {
    (function () {
      for (const x of iterable2) return;
    })();
  }).toThrow(TypeError);
  expect(iterable2.returnCalls).toBe(1);

  const iterable3 = makeIterable(returnValue);
  const err = new Error();
  expect(() => {
    for (const x of iterable3) throw err;
  }).toThrow(err);
  expect(iterable3.returnCalls).toBe(1);
}

const iterable = makeIterable({});
expect(() => {
  for (const x of iterable) break;
}).not.toThrow();
expect(iterable.returnCalls).toBe(1);
