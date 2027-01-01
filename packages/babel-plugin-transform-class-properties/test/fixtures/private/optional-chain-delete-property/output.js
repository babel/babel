var _Foo;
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
    Foo === null || Foo === void 0 || delete _self._.unicorn;
    (_deep$very$o = deep?.very.o) === null || _deep$very$o === void 0 || delete babelHelpers.assertClassBrand(Foo, _deep$very$o.Foo, _self)._.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.self?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf().unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf?.().unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.getSelf().unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.getSelf?.().unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf?.()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.getSelf()?.self.unicorn;
    o === null || o === void 0 || delete babelHelpers.assertClassBrand(Foo, o.Foo, _self)._?.getSelf?.()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.unicorn;
    (_fnDeep$very$o = fnDeep?.().very.o) === null || _fnDeep$very$o === void 0 || delete babelHelpers.assertClassBrand(Foo, _fnDeep$very$o.Foo, _self)._.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.self?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf?.().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.getSelf().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.getSelf?.().unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf?.()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.getSelf()?.self.unicorn;
    fn === null || fn === void 0 || delete babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._?.getSelf?.()?.self.unicorn;
  }
}
_Foo = Foo;
var _x = {
  _: 1
};
var _self = {
  _: _Foo
};
babelHelpers.defineProperty(Foo, "self", _Foo);
Foo.test();
