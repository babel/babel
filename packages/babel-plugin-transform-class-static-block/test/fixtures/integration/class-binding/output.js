let Foo = (_Foo => {
  "use strict";

  class Foo {}
  _Foo = Foo;
  babelHelpers.defineProperty(Foo, "bar", 42);
  _Foo.foo = _Foo.bar;
  return Foo;
})();
expect(Foo.foo).toBe(42);
