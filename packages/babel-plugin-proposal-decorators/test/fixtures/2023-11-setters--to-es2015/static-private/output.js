let _initStatic, _call_a;
const dec = () => {};
let Foo = (_Foo => {
  "use strict";

  class Foo {
    static setA(v) {
      babelHelpers.classPrivateSetter(Foo, _call_a, this, v);
    }
  }
  _Foo = Foo;
  (() => {
    [_call_a, _initStatic] = babelHelpers.applyDecs2311(_Foo, [], [[dec, 12, "a", function (v) {
      return this.value = v;
    }]]).e;
    _initStatic(_Foo);
  })();
  babelHelpers.defineProperty(Foo, "value", 1);
  return Foo;
})();
