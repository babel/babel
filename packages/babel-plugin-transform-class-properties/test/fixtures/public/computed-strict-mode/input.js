class A {
  [(x = 1)] = 1;
  static [function () { return this; }.call()] = 2;
  [(() => { delete object.x; })()]() {}
  [unchanged()] = 3;
}

function* gen() {
  class B {
    [yield (x = 1)] = 1;
    [({ [yield]() {} }, x = 1)] = 2;
  }
}

async function asyncFn() {
  class C {
    [({ [await 1]() {} }, x = 1)] = 1;
  }
}
