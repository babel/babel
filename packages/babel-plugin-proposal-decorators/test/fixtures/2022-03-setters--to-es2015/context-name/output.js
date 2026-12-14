let _initStatic, _call_a, _computedKey;
const logs = [];
const dec = (value, context) => {
  logs.push(context.name);
};
const f = () => {
  logs.push("computing f");
  return {
    [Symbol.toPrimitive]: () => (logs.push("calling toPrimitive"), "f()")
  };
};
let Foo = (_Foo => {
  "use strict";

  _computedKey = babelHelpers.toPropertyKey(f());
  class Foo {
    static set a(v) {}
    static set "b"(v) {}
    static set ["c"](v) {}
    static set 0(v) {}
    static set [1](v) {}
    static set 2n(v) {}
    static set [3n](v) {}
    static set [_computedKey](v) {}
  }
  _Foo = Foo;
  (() => {
    [_call_a, _initStatic] = babelHelpers.applyDecs2203R(_Foo, [[dec, 9, "a"], [dec, 9, "a", function (v) {}], [dec, 9, "b"], [dec, 9, "c"], [dec, 9, 0], [dec, 9, 1], [dec, 9, 2n], [dec, 9, 3n], [dec, 9, _computedKey]], []).e;
    _initStatic(_Foo);
  })();
  return Foo;
})();
expect(logs).toStrictEqual(["computing f", "calling toPrimitive", "a", "#a", "b", "c", "0", "1", "2", "3", "f()"]);
