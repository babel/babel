// With a Symbol polyfill whose symbols are objects, strings may have an
// iterator while arrays have none: for example core-js/es/symbol and
// core-js/es/string loaded in an ES5 engine, without the array iterator.
// Destructuring and spread must still work.
delete Array.prototype[Symbol.iterator];
delete Array.prototype.values;
delete String.prototype[Symbol.iterator];
globalThis.Symbol = function Symbol() {};
Symbol.iterator = {};
String.prototype[Symbol.iterator] = function () {};
expect(typeof ""[Symbol.iterator]).toBe("function");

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
