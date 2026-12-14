// Only classes whose definition has no effects are pure
class Pure {
  #method() {}
}
class ComputedKey {
  [(++n, "x")]() {}
  #method() {}
}
class Heritage extends (++n, Object) {
  #method() {}
}
class StaticBlock {
  static {
    ++n;
  }
  #method() {}
}
