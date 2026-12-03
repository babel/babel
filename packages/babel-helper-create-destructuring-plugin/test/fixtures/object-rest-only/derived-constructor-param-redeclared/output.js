const _excluded = ["a"],
  _excluded2 = ["p"];
class C extends Base {
  constructor(b, _ref) {
    let {
        a = b
      } = _ref,
      z = babelHelpers.objectWithoutProperties(_ref, _excluded);
    return (b => {
      super();
      var b = "bv";
      this.v = [a, b, z];
    })(b);
  }
}
class D extends Base {
  constructor(_ref2) {
    let {
        p
      } = _ref2,
      z = babelHelpers.objectWithoutProperties(_ref2, _excluded2);
    return (z => {
      super();
      function z() {}
      this.v = [p, typeof z];
    })(z);
  }
}
