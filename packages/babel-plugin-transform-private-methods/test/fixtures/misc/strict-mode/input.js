class A {
  #method() {
    return this;
  }
  #defaults(a = this) {
    return a;
  }
  static *#generator(...args) {
    yield this;
  }
  #length(a, [b], c = 1, d) {}
  #directive() {
    "use strict";
    return this;
  }
  get #accessor() {
    return function () {
      return this;
    };
  }
  set #accessor([value]) {
    value.x = 1;
  }
}
