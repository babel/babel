// The heritage of a class compiled in the strict arrow function is compiled
// once, in its new position.
class A extends class {
  t() {
    return 1;
  }
} {
  #method() {
    return 2;
  }
  u() {
    return this.#method() + this.t();
  }
}
expect(new A().u()).toBe(3);

var object = { a: { B: A } };
class B extends object.a?.B {
  #method() {
    return 3;
  }
  v() {
    return this.#method() + this.u();
  }
}
expect(new B().v()).toBe(6);
