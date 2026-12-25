class A extends (function () { return this; })() {
  [key()] = 1;
}

// Constant keys stay in the class, and so does the heritage
class B extends (function () { return this; })() {
  ["key"] = 1;
}

// A heritage that stays in the class is strict there
class C extends function () { this.y = 2; } {
  [key()] = 1;
}
