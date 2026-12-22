// In an engine without Symbol, core-js-pure does not patch the native
// prototypes: the helpers must find the iterator of strings and arrays
// through getIteratorMethod, not by reading the polyfilled Symbol.iterator.
delete Array.prototype[Symbol.iterator];
delete Array.prototype.values;
delete String.prototype[Symbol.iterator];
delete globalThis.Symbol;

var toConsumableArray = require("@babel/runtime-corejs3/helpers/toConsumableArray");
var toArray = require("@babel/runtime-corejs3/helpers/toArray");
var slicedToArray = require("@babel/runtime-corejs3/helpers/slicedToArray");

// Strings are iterated by code point
expect(toConsumableArray("a\u{1F600}b")).toEqual(["a", "\u{1F600}", "b"]);
expect(toArray("a\u{1F600}b")).toEqual(["a", "\u{1F600}", "b"]);
expect(slicedToArray("\u{1F600}b", 2)).toEqual(["\u{1F600}", "b"]);

var array = [1, 2, 3];
expect(toConsumableArray(array)).toEqual([1, 2, 3]);
expect(toConsumableArray(array)).not.toBe(array);
expect(toArray(array)).toEqual([1, 2, 3]);
expect(slicedToArray(array, 2)[0]).toBe(1);
expect(slicedToArray(array, 2)[1]).toBe(2);
