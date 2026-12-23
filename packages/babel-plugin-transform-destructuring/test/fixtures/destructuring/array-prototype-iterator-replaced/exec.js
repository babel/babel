// Array destructuring and spread must call a replaced
// Array.prototype[Symbol.iterator], not read the elements directly.
// The arrays come from a call, so that they go through the helpers.
Array.prototype[Symbol.iterator] = function* () {
  yield 42;
};

function getArray() {
  return [1, 2, 3];
}

var [x] = getArray();
expect(x).toBe(42);

var [y, ...rest] = getArray();
expect(y).toBe(42);
expect(rest).toEqual([]);

expect([...getArray()]).toEqual([42]);
