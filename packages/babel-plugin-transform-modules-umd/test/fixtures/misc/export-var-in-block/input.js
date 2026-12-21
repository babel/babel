export { a, b, c };

{
  var a = 7;
}

for (var { b } = { b: 7 }; false; ) {}

for (var c of [1, 7]) {}
