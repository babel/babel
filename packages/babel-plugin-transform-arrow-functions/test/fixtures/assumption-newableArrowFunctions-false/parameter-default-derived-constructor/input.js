class B {}
class C extends B {
  constructor(g = () => 1) {
    super();
    this.v = g();
  }
}
