class B extends A {
  m(x, y = () => x) {
    var x;
    return [y(), x, super.m()];
  }
}
