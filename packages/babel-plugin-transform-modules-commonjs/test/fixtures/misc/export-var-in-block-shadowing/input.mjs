export { x, y, z, w };

try {
  throw 1;
} catch (x) {
  var x = 7;
  for (var x of [1, 7]) {}
  for (var { x } = { x: 7 }; false; ) {}
  for (var [x, y] of [[1, 2]]) {}
  for (var { x } = { x: 1 }, y = 2; false; ) {}
  for (var { x, z } = { x: 1, z: 3 }; false; ) {}
}

{
  let x = 7;
}

{
  class x {}
}

{
  let exports = 1;
  var w = 7;
  console.log(exports);
}

for (var w of [1, 7]) {
  let exports = 1;
  console.log(exports);
}

class C {
  static {
    var x = 7;
  }
}
