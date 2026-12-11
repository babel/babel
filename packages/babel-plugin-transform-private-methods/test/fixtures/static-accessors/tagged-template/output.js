class Foo {
  static test() {
    var receiver = babelHelpers.classPrivateGetter(Foo, this, _get_tag).bind(this)``;
    expect(receiver).toBe(this);
  }
}
function _get_tag(_this) {
  "use strict";

  return function () {
    return this;
  };
}
