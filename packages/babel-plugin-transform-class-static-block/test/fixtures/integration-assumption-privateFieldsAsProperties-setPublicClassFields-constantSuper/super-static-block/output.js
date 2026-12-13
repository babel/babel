let Foo = ((_ref, _Foo, _Class) => {
  "use strict";

  class Foo extends (_ref = (_Class = class _ref {}, _Class.bar = 42, _Class)) {}
  _Foo = Foo;
  Foo.bar = 21;
  _Foo.foo = _ref.bar;
  return Foo;
})();
expect(Foo.foo).toBe(42);
