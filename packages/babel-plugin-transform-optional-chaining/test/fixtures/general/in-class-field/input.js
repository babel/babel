class A {
  x = a?.b;
  static y = a.b?.c?.();
  [a?.b] = 1;
  static {
    this.z = a?.b;
  }
}
