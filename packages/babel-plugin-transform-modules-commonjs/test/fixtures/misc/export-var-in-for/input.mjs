export { a, b, c, d, e, f, g, h, i, j };

for (var a = 7; false; ) {}
for (var { b } = { b: 7 }; false; ) {}
for (var { b } = { b: 8 }; false; ) {}
for (var c = () => 1; false; ) {}
for (var d = 1, { e } = { e: 2 }; false; ) {}

var j = 1;
for (var { j } = { j: 2 }; false; ) {}

for (var f of [1, 7]) {}
for (var { g } of [{ g: 7 }]) {}
for (var h in { a: 1 }) {}
for (var i of [1, 7]) {
  let i = 9;
}
for (var f of [1, 7]) ;
