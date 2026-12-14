// The class is not defined when its heritage is evaluated
expect(() => {
  class C extends (C, Object) {
    #method() {}
  }
}).toThrow(ReferenceError);
