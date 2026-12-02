class B {}
class C extends B {
  constructor(a, g = () => arguments.length) {
    super();
    this.v = g();
  }
}
