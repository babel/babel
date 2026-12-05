class Foo {
  #x;

  test(o) {
    if (((o?.#x))) {}
    return (o?.#x);
  }
}
