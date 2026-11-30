var _Foo;
var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
var _self = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("self");
class Foo {
  static getSelf() {
    return this;
  }
  static test() {
    var _deep$very$o, _fnDeep$very$o, _ref, _self2, _ref2, _getSelf, _ref3, _ref4, _ref5, _getSelf2, _getSelf3, _ref6, _ref7, _ref8, _ref9, _self3, _ref0, _getSelf4, _ref1, _ref10, _ref11, _getSelf5, _getSelf6, _ref12, _ref13, _ref14;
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
    Foo == null || delete babelHelpers.classPrivateFieldLooseBase(Foo, _self)[_self].unicorn;
    (_deep$very$o = deep == null ? void 0 : deep.very.o) == null || delete babelHelpers.classPrivateFieldLooseBase(_deep$very$o.Foo, _self)[_self].unicorn;
    o == null || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].unicorn;
    o == null || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self.unicorn;
    o == null || (_ref = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || delete _ref.self.unicorn;
    o == null || (_self2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self) == null || delete _self2.self.unicorn;
    o == null || (_ref2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || (_ref2 = _ref2.self) == null || delete _ref2.self.unicorn;
    o == null || delete babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf().unicorn;
    o == null || (_getSelf = (_ref3 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null || delete _getSelf.call(_ref3).unicorn;
    o == null || (_ref4 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || delete _ref4.getSelf().unicorn;
    o == null || (_ref5 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || _ref5.getSelf == null || delete _ref5.getSelf().unicorn;
    o == null || (_getSelf2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf()) == null || delete _getSelf2.self.unicorn;
    o == null || (_getSelf3 = (_ref6 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null || (_getSelf3 = _getSelf3.call(_ref6)) == null || delete _getSelf3.self.unicorn;
    o == null || (_ref7 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || (_ref7 = _ref7.getSelf()) == null || delete _ref7.self.unicorn;
    o == null || (_ref8 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || _ref8.getSelf == null || (_ref8 = _ref8.getSelf()) == null || delete _ref8.self.unicorn;
    fn == null || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].unicorn;
    (_fnDeep$very$o = fnDeep == null ? void 0 : fnDeep().very.o) == null || delete babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o.Foo, _self)[_self].unicorn;
    fn == null || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].unicorn;
    fn == null || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self.unicorn;
    fn == null || (_ref9 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || delete _ref9.self.unicorn;
    fn == null || (_self3 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self) == null || delete _self3.self.unicorn;
    fn == null || (_ref0 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || (_ref0 = _ref0.self) == null || delete _ref0.self.unicorn;
    fn == null || delete babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf().unicorn;
    fn == null || (_getSelf4 = (_ref1 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null || delete _getSelf4.call(_ref1).unicorn;
    fn == null || (_ref10 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || delete _ref10.getSelf().unicorn;
    fn == null || (_ref11 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || _ref11.getSelf == null || delete _ref11.getSelf().unicorn;
    fn == null || (_getSelf5 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf()) == null || delete _getSelf5.self.unicorn;
    fn == null || (_getSelf6 = (_ref12 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null || (_getSelf6 = _getSelf6.call(_ref12)) == null || delete _getSelf6.self.unicorn;
    fn == null || (_ref13 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || (_ref13 = _ref13.getSelf()) == null || delete _ref13.self.unicorn;
    fn == null || (_ref14 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || _ref14.getSelf == null || (_ref14 = _ref14.getSelf()) == null || delete _ref14.self.unicorn;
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
