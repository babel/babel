var _Foo;
class Foo {}
_Foo = Foo;
babelHelpers.defineProperty(Foo, "bar", 42);
(() => {
  "use strict";

  _Foo.foo = _Foo.bar;
})();
expect(Foo.foo).toBe(42);
