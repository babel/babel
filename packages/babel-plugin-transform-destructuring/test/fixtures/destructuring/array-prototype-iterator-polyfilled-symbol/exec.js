// With a Symbol polyfill whose symbols are objects (like es6-symbol in an
// ES5 engine), arrays may have no iterator under Symbol.iterator even though
// Array.prototype.values is defined. Destructuring and spread must still work.
delete Array.prototype[Symbol.iterator];
globalThis.Symbol = function Symbol() {};
Symbol.iterator = {};
expect(typeof [].values).toBe("function");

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
