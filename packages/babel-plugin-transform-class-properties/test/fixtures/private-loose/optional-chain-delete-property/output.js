var _Foo;
var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
var _self = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("self");
class Foo {
  static getSelf() {
    return this;
  }
  static test() {
    var _deep$very$o, _fnDeep$very$o;
    const o = {
      Foo: Foo
    };
    const deep = {
      very: {
        o
      }
    };
    function fn() {
      return o;
    }
    function fnDeep() {
      return deep;
    }
    Foo === null || Foo === void 0 || delete babelHelpers.classPrivateFieldLooseBase(Foo, _self)[_self].unicorn;
    (_deep$very$o = deep?.very.o) === null || _deep$very$o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(_deep$very$o.Foo, _self)[_self].unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.self?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf().unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf?.().unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.getSelf().unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.getSelf?.().unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf?.()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.getSelf()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]?.getSelf?.()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].unicorn;
    (_fnDeep$very$o = fnDeep?.().very.o) === null || _fnDeep$very$o === void 0 || delete babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o.Foo, _self)[_self].unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.self?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf?.().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.getSelf().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.getSelf?.().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf?.()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.getSelf()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]?.getSelf?.()?.self.unicorn;
  }
}
_Foo = Foo;
Object.defineProperty(Foo, _x, {
  writable: true,
  value: 1
});
Object.defineProperty(Foo, _self, {
  writable: true,
  value: _Foo
});
Foo.self = _Foo;
Foo.test();
