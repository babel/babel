class C extends Base {
  constructor() {
    let a = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : 2;
    return (a => {
      super();
      function a() {}
      this.v = typeof a;
    })(a);
  }
}
