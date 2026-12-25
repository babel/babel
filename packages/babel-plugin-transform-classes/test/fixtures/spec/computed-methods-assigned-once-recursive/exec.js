// A named function called immediately can call itself again, which assigns
// the key again before the outer class is defined
let key;
const names = [];
(function f(n) {
  key = "k" + n;
  class A {
    [key]() {}
    [n ? (f(n - 1), "x") : "y"]() {}
  }
  names.push(Object.getOwnPropertyNames(A.prototype).join());
})(1);

expect(names).toEqual(["constructor,k0,y", "constructor,k1,x"]);

// So can a sloppy function without a name
let sloppyKey;
const sloppyNames = [];
(function (n) {
  const callee = arguments.callee;
  sloppyKey = "k" + n;
  class A {
    [sloppyKey]() {}
    [n ? (callee(n - 1), "x") : "y"]() {}
  }
  sloppyNames.push(Object.getOwnPropertyNames(A.prototype).join());
})(1);

expect(sloppyNames).toEqual(["constructor,k0,y", "constructor,k1,x"]);
