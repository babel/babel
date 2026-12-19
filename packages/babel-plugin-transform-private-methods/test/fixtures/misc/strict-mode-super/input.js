// The class is not moved into a strict arrow function, because of the super
// of the enclosing method.
var object = {
  __proto__: { key: "a" },
  method() {
    class A {
      [super.key]() {}
      #method() {}
    }
    return A;
  },
};
