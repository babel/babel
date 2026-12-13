let Foo = (_Foo => {
  "use strict";

  class Foo {
    static getSelf() {
      return this;
    }
    static test() {
      var _ref11, _ref12, _ref13, _ref14, _ref15, _ref15$getSelf, _ref16, _ref17, _ref18, _ref19, _ref20, _ref20$getSelf;
      var _o$Foo, _o$Foo2, _o$Foo3, _deep$very$o, _deep$very$o$Foo, _deep$very$o2, _deep$very$o2$Foo, _deep$very$o3, _deep$very$o3$Foo, _babelHelpers$assertC, _babelHelpers$assertC2, _ref, _ref$self, _ref2, _ref2$self, _self2, _self2$self, _babelHelpers$assertC3, _babelHelpers$assertC4, _ref3, _ref3$call, _ref4, _ref4$getSelf, _getSelf, _ref5, _getSelf$call, _ref6, _ref6$self, _babelHelpers$assertC5, _call, _call$self, _getSelf2, _getSelf2$self, _getSelf3, _getSelf3$self, _fn$Foo, _fn$Foo2, _fn$Foo3, _fnDeep$very$o, _fnDeep$very$o$Foo, _fnDeep$very$o2, _fnDeep$very$o2$Foo, _fnDeep$very$o3, _fnDeep$very$o3$Foo, _babelHelpers$assertC6, _babelHelpers$assertC7, _ref7, _ref7$self, _ref8, _ref8$self, _self3, _self3$self, _babelHelpers$assertC8, _babelHelpers$assertC9, _ref9, _ref9$call, _ref0, _ref0$getSelf, _getSelf4, _ref1, _getSelf4$call, _ref10, _ref10$self, _babelHelpers$assertC0, _call2, _call2$self, _getSelf5, _getSelf5$self, _getSelf6, _getSelf6$self;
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
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo = o.Foo, _m)._.call(_o$Foo);
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo2 = o.Foo, _m)._.call(_o$Foo2).toString;
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo3 = o.Foo, _m)._.call(_o$Foo3).toString();
      (_deep$very$o = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o$Foo = _deep$very$o.Foo, _m)._.call(_deep$very$o$Foo);
      (_deep$very$o2 = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o2$Foo = _deep$very$o2.Foo, _m)._.call(_deep$very$o2$Foo).toString;
      (_deep$very$o3 = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o3$Foo = _deep$very$o3.Foo, _m)._.call(_deep$very$o3$Foo).toString();
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._, _m)._.call(_babelHelpers$assertC);
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC2 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self, _m)._.call(_babelHelpers$assertC2);
      (_ref = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref$self = _ref.self, _m)._.call(_ref$self);
      (_ref2 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self) === null || _ref2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref2$self = _ref2.self, _m)._.call(_ref2$self);
      (_self2 = (_ref11 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref11 === void 0 ? void 0 : _ref11.self) === null || _self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self2$self = _self2.self, _m)._.call(_self2$self);
      o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC3 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf(), _m)._.call(_babelHelpers$assertC3);
      (_ref3 = o === null || o === void 0 ? void 0 : (_babelHelpers$assertC4 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _ref3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref3$call = _ref3.call(_babelHelpers$assertC4), _m)._.call(_ref3$call);
      (_ref4 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref4$getSelf = _ref4.getSelf(), _m)._.call(_ref4$getSelf);
      (_getSelf = (_ref12 = _ref5 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref12 === void 0 ? void 0 : _ref12.getSelf) === null || _getSelf === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$call = _getSelf.call(_ref5), _m)._.call(_getSelf$call);
      (_ref6 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf()) === null || _ref6 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref6$self = _ref6.self, _m)._.call(_ref6$self);
      (_call = (_ref13 = o === null || o === void 0 ? void 0 : (_babelHelpers$assertC5 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _ref13 === void 0 ? void 0 : _ref13.call(_babelHelpers$assertC5)) === null || _call === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call$self = _call.self, _m)._.call(_call$self);
      (_getSelf2 = (_ref14 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref14 === void 0 ? void 0 : _ref14.getSelf()) === null || _getSelf2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf2$self = _getSelf2.self, _m)._.call(_getSelf2$self);
      (_getSelf3 = (_ref15 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref15 === void 0 || (_ref15$getSelf = _ref15.getSelf) === null || _ref15$getSelf === void 0 ? void 0 : _ref15$getSelf.call(_ref15)) === null || _getSelf3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf3$self = _getSelf3.self, _m)._.call(_getSelf3$self);
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo = fn().Foo, _m)._.call(_fn$Foo);
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo2 = fn().Foo, _m)._.call(_fn$Foo2).toString;
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo3 = fn().Foo, _m)._.call(_fn$Foo3).toString();
      (_fnDeep$very$o = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o$Foo = _fnDeep$very$o.Foo, _m)._.call(_fnDeep$very$o$Foo);
      (_fnDeep$very$o2 = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o2$Foo = _fnDeep$very$o2.Foo, _m)._.call(_fnDeep$very$o2$Foo).toString;
      (_fnDeep$very$o3 = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o3$Foo = _fnDeep$very$o3.Foo, _m)._.call(_fnDeep$very$o3$Foo).toString();
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC6 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._, _m)._.call(_babelHelpers$assertC6);
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC7 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self, _m)._.call(_babelHelpers$assertC7);
      (_ref7 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref7 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref7$self = _ref7.self, _m)._.call(_ref7$self);
      (_ref8 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self) === null || _ref8 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref8$self = _ref8.self, _m)._.call(_ref8$self);
      (_self3 = (_ref16 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref16 === void 0 ? void 0 : _ref16.self) === null || _self3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self3$self = _self3.self, _m)._.call(_self3$self);
      fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC8 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf(), _m)._.call(_babelHelpers$assertC8);
      (_ref9 = fn === null || fn === void 0 ? void 0 : (_babelHelpers$assertC9 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _ref9 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref9$call = _ref9.call(_babelHelpers$assertC9), _m)._.call(_ref9$call);
      (_ref0 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref0 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref0$getSelf = _ref0.getSelf(), _m)._.call(_ref0$getSelf);
      (_getSelf4 = (_ref17 = _ref1 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref17 === void 0 ? void 0 : _ref17.getSelf) === null || _getSelf4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf4$call = _getSelf4.call(_ref1), _m)._.call(_getSelf4$call);
      (_ref10 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf()) === null || _ref10 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref10$self = _ref10.self, _m)._.call(_ref10$self);
      (_call2 = (_ref18 = fn === null || fn === void 0 ? void 0 : (_babelHelpers$assertC0 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _ref18 === void 0 ? void 0 : _ref18.call(_babelHelpers$assertC0)) === null || _call2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call2$self = _call2.self, _m)._.call(_call2$self);
      (_getSelf5 = (_ref19 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref19 === void 0 ? void 0 : _ref19.getSelf()) === null || _getSelf5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf5$self = _getSelf5.self, _m)._.call(_getSelf5$self);
      (_getSelf6 = (_ref20 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref20 === void 0 || (_ref20$getSelf = _ref20.getSelf) === null || _ref20$getSelf === void 0 ? void 0 : _ref20$getSelf.call(_ref20)) === null || _getSelf6 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf6$self = _getSelf6.self, _m)._.call(_getSelf6$self);
    }
  }
  _Foo = Foo;
  var _x = {
    _: 1
  };
  var _m = {
    _: function () {
      return babelHelpers.assertClassBrand(_Foo, this, _x)._;
    }
  };
  var _self = {
    _: _Foo
  };
  babelHelpers.defineProperty(Foo, "self", _Foo);
  return Foo;
})();
Foo.test();
