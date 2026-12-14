class C {
  #x = 1;

  f(o) {
    return (o?.#x)++;
  }
}
