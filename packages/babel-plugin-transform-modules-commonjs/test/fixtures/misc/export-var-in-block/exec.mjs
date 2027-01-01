{
  var a = 1;
}
if (true) {
  var b = 2;
}
try {
  var c = 3;
} catch {}
for (var d = 4; false; ) {}
switch (0) {
  case 0:
    var e = 5;
}
label: {
  var { f } = { f: 6 };
}
{
  {
    var g = 7, h = 8;
  }
}

try {
  throw 0;
} catch (i) {
  var i = 9;
}
{
  let j = 10;
  class k {}
}
var j, k;

export { a, b, c, d, e, f, g, h, h as h2, i, j, k };

expect({ ...exports }).toEqual({
  a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, h2: 8,
  i: undefined, j: undefined, k: undefined,
});
