// The class is defined in sloppy code
expect((function () { return this; })()).not.toBeUndefined();

let heritageThis = null;
let key = 0;

class A extends (function () { heritageThis = this; return Object; })() {
  [key++] = 1;
}

expect(heritageThis).toBeUndefined();
expect(new A()[0]).toBe(1);
