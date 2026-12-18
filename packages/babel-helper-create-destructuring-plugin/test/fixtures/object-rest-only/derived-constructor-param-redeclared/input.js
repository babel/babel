class C extends Base {
  constructor(b, { a = b, ...z }) {
    super();
    var b = "bv";
    this.v = [a, b, z];
  }
}
class D extends Base {
  constructor({ p, ...z }) {
    super();
    function z() {}
    this.v = [p, typeof z];
  }
}
