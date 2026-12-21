"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.z = exports.y = exports.x = exports.w = void 0;
var z;
try {
  throw 1;
} catch (x) {
  var x = 7;
  for (var x of [1, 7]) {}
  for (var {
    x
  } = {
    x: 7
  }; false;) {}
  for (var [x, y] of [[1, 2]]) {
    exports.y = y;
  }
  for (var {
      x
    } = {
      x: 1
    }, y = exports.y = 2; false;) {}
  for ({
    x,
    z
  } = {
    x: 1,
    z: 3
  }, exports.z = z; false;) {}
}
{
  let x = 7;
}
{
  class x {}
}
{
  let _exports = 1;
  var w = exports.w = 7;
  console.log(_exports);
}
for (var w of [1, 7]) {
  exports.w = w;
  let _exports2 = 1;
  console.log(_exports2);
}
class C {
  static {
    var x = 7;
  }
}
