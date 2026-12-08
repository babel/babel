class A {
  static {
    this.x = 1;
  }
  static {
    const fn = function () {
      return this;
    };
    fn();
  }
  static {
    unchanged();
  }
  static {
    let a = 1;
    a++;
  }
}
