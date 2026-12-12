// Engines such as Duktape have native symbols, including Symbol.iterator, but
// no iteration protocol: neither arrays nor strings have an iterator.
// Destructuring and spread must still work there.
delete Array.prototype[Symbol.iterator];
delete Array.prototype.values;
delete String.prototype[Symbol.iterator];

function getArray() {
  return [1, 2, 3];
}

var [x, y] = getArray();
expect(x).toBe(1);
expect(y).toBe(2);

var [z, ...rest] = getArray();
expect(z).toBe(1);
expect(rest).toEqual([2, 3]);

expect([...getArray()]).toEqual([1, 2, 3]);
