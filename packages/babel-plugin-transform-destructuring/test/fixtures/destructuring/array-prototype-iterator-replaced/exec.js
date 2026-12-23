// Array destructuring and spread must call a replaced
// Array.prototype[Symbol.iterator], not read the elements directly.
// The arrays come from a call, so that they go through the helpers.
// The helpers detect the replacement by comparing it with
// Array.prototype.values, which Node.js < 10.9 does not have.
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
