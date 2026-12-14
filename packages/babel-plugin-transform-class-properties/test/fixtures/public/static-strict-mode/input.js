class A {
  static value = (function () {
    return this;
  })();
  static method = function () {
    return this;
  };
  static arrow = () => {
    x = 1;
  };
  static concise = object => (object.x = 1);
  static nonSimple = function (a = 1) {
    return this;
  };
  static strictMethod = {
    [(object.x = 1)]() {
      "use strict";
    },
  };
  static unchanged = [key, () => key, class { m() { return this; } }];
}
