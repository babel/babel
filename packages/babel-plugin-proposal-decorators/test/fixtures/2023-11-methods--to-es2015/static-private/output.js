var _Foo;
let _initStatic, _call_a;
const dec = () => {};
class Foo {
  static callA() {
    return babelHelpers.assertClassBrand(Foo, this, _a)._.call(this);
  }
}
_Foo = Foo;
(() => {
  "use strict";

  [_call_a, _initStatic] = babelHelpers.applyDecs2311(_Foo, [], [[dec, 10, "a", function () {
    return this.value;
  }]]).e;
  _initStatic(_Foo);
})();
var _a = {
  _: _call_a
};
babelHelpers.defineProperty(Foo, "value", 1);
