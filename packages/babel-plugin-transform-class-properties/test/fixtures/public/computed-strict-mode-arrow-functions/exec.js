// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

let heritageThis = null;
let keyThis = null;
const key = () => "field";

class A extends (function () { heritageThis = this; return Object; })() {
  [key()] = 1;
  [(function () { keyThis = this; return "method"; })()]() {}
}

expect(heritageThis).toBeUndefined();
expect(keyThis).toBeUndefined();
expect(new A().field).toBe(1);
expect(Object.getOwnPropertyNames(A.prototype)).toEqual([
  "constructor",
  "method",
]);
