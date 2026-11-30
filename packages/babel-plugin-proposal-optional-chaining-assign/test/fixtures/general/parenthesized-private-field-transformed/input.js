class A {
  #x;

  method(obj) {
    (obj?.#x) = 1;
    (obj?.#x) += 2;
    (obj?.#x.y) ??= 3;
  }
}
