export {};
let foo = 1;
var bar = 1;

declare global {
  let foo: number;
  var bar: number;
}

class bar2 {}
declare global {
  var bar2: number;
}
