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
expect(Object.getOwnPropertyNames(object.method().prototype)).toEqual(["constructor", "a"]);
