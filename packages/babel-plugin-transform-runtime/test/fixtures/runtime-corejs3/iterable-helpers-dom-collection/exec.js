// core-js-pure knows how to iterate DOM collections, including in browsers
// where they have no Symbol.iterator method: the helpers must find their
// iterator through getIteratorMethod.
var nodeList = { length: 2, 0: "a", 1: "b" };
nodeList[Symbol.toStringTag] = "NodeList";
expect(nodeList[Symbol.iterator]).toBeUndefined();

var toConsumableArray = require("@babel/runtime-corejs3/helpers/toConsumableArray");
var toArray = require("@babel/runtime-corejs3/helpers/toArray");
var slicedToArray = require("@babel/runtime-corejs3/helpers/slicedToArray");

expect(toConsumableArray(nodeList)).toEqual(["a", "b"]);
expect(toArray(nodeList)).toEqual(["a", "b"]);
expect(slicedToArray(nodeList, 1)).toEqual(["a"]);
