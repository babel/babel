// Array destructuring and spread must throw when
// Array.prototype[Symbol.iterator] has been deleted.
// The arrays come from a call, so that they go through the helpers.
delete Array.prototype[Symbol.iterator];

function getArray() {
  return [1, 2, 3];
}

expect(() => {
  var [x] = getArray();
}).toThrow(TypeError);

expect(() => {
  var [y, ...rest] = getArray();
}).toThrow(TypeError);

expect(() => {
  [...getArray()];
}).toThrow(TypeError);
