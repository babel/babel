class Foo {
  #b;

  test(o) {
    (o?.#b?.m)();
    (o?.#b?.m.n)();
    (o?.#b.c?.d)``;
  }
}
