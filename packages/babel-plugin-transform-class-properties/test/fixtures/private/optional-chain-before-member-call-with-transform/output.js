let Foo = (_Foo => {
  "use strict";

  class Foo {
    static getSelf() {
      return this;
    }
    static test() {
      var _ref9, _ref0, _getSelf11, _ref1, _ref10, _ref11, _ref11$getSelf, _ref12, _ref13, _getSelf12, _ref14, _ref15, _ref16, _ref16$getSelf;
      var _o$Foo, _o$Foo2, _o$Foo3, _deep$very$o, _deep$very$o$Foo, _deep$very$o2, _deep$very$o2$Foo, _deep$very$o3, _deep$very$o3$Foo, _babelHelpers$assertC, _babelHelpers$assertC2, _ref, _ref$self, _self2, _self2$self, _self3, _self3$self, _babelHelpers$assertC3, _getSelf, _ref2, _getSelf$call, _ref3, _ref3$getSelf, _getSelf2, _ref4, _getSelf2$call, _getSelf3, _getSelf3$self, _getSelf4, _getSelf4$self, _getSelf5, _getSelf5$self, _getSelf6, _getSelf6$self, _fn$Foo, _fn$Foo2, _fn$Foo3, _fnDeep$very$o, _fnDeep$very$o$Foo, _fnDeep$very$o2, _fnDeep$very$o2$Foo, _fnDeep$very$o3, _fnDeep$very$o3$Foo, _babelHelpers$assertC4, _babelHelpers$assertC5, _ref5, _ref5$self, _self4, _self4$self, _self5, _self5$self, _babelHelpers$assertC6, _getSelf7, _ref6, _getSelf7$call, _ref7, _ref7$getSelf, _getSelf8, _ref8, _getSelf8$call, _getSelf9, _getSelf9$self, _getSelf0, _getSelf0$self, _getSelf1, _getSelf1$self, _getSelf10, _getSelf10$self;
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
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _o$Foo = o.Foo, _m)._.call(_o$Foo);
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _o$Foo2 = o.Foo, _m)._.call(_o$Foo2).toString;
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _o$Foo3 = o.Foo, _m)._.call(_o$Foo3).toString();
      (_deep$very$o = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o === void 0 || babelHelpers.assertClassBrand(Foo, _deep$very$o$Foo = _deep$very$o.Foo, _m)._.call(_deep$very$o$Foo);
      (_deep$very$o2 = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o2 === void 0 || babelHelpers.assertClassBrand(Foo, _deep$very$o2$Foo = _deep$very$o2.Foo, _m)._.call(_deep$very$o2$Foo).toString;
      (_deep$very$o3 = deep === null || deep === void 0 ? void 0 : deep.very.o) === null || _deep$very$o3 === void 0 || babelHelpers.assertClassBrand(Foo, _deep$very$o3$Foo = _deep$very$o3.Foo, _m)._.call(_deep$very$o3$Foo).toString();
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._, _m)._.call(_babelHelpers$assertC);
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC2 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self, _m)._.call(_babelHelpers$assertC2);
      o === null || o === void 0 || ((_ref = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref$self = _ref.self, _m)._.call(_ref$self));
      o === null || o === void 0 || ((_self2 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self) === null || _self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self2$self = _self2.self, _m)._.call(_self2$self));
      o === null || o === void 0 || ((_self3 = (_ref9 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref9 === void 0 ? void 0 : _ref9.self) === null || _self3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self3$self = _self3.self, _m)._.call(_self3$self));
      o === null || o === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC3 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf(), _m)._.call(_babelHelpers$assertC3);
      o === null || o === void 0 || ((_getSelf = (_ref2 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _getSelf === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$call = _getSelf.call(_ref2), _m)._.call(_getSelf$call));
      o === null || o === void 0 || ((_ref3 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref3$getSelf = _ref3.getSelf(), _m)._.call(_ref3$getSelf));
      o === null || o === void 0 || ((_getSelf2 = (_ref0 = _ref4 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref0 === void 0 ? void 0 : _ref0.getSelf) === null || _getSelf2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf2$call = _getSelf2.call(_ref4), _m)._.call(_getSelf2$call));
      o === null || o === void 0 || ((_getSelf3 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf()) === null || _getSelf3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf3$self = _getSelf3.self, _m)._.call(_getSelf3$self));
      o === null || o === void 0 || ((_getSelf4 = (_getSelf11 = (_ref1 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _getSelf11 === void 0 ? void 0 : _getSelf11.call(_ref1)) === null || _getSelf4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf4$self = _getSelf4.self, _m)._.call(_getSelf4$self));
      o === null || o === void 0 || ((_getSelf5 = (_ref10 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref10 === void 0 ? void 0 : _ref10.getSelf()) === null || _getSelf5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf5$self = _getSelf5.self, _m)._.call(_getSelf5$self));
      o === null || o === void 0 || ((_getSelf6 = (_ref11 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref11 === void 0 || (_ref11$getSelf = _ref11.getSelf) === null || _ref11$getSelf === void 0 ? void 0 : _ref11$getSelf.call(_ref11)) === null || _getSelf6 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf6$self = _getSelf6.self, _m)._.call(_getSelf6$self));
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _fn$Foo = fn().Foo, _m)._.call(_fn$Foo);
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _fn$Foo2 = fn().Foo, _m)._.call(_fn$Foo2).toString;
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _fn$Foo3 = fn().Foo, _m)._.call(_fn$Foo3).toString();
      (_fnDeep$very$o = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o === void 0 || babelHelpers.assertClassBrand(Foo, _fnDeep$very$o$Foo = _fnDeep$very$o.Foo, _m)._.call(_fnDeep$very$o$Foo);
      (_fnDeep$very$o2 = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o2 === void 0 || babelHelpers.assertClassBrand(Foo, _fnDeep$very$o2$Foo = _fnDeep$very$o2.Foo, _m)._.call(_fnDeep$very$o2$Foo).toString;
      (_fnDeep$very$o3 = fnDeep === null || fnDeep === void 0 ? void 0 : fnDeep().very.o) === null || _fnDeep$very$o3 === void 0 || babelHelpers.assertClassBrand(Foo, _fnDeep$very$o3$Foo = _fnDeep$very$o3.Foo, _m)._.call(_fnDeep$very$o3$Foo).toString();
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC4 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._, _m)._.call(_babelHelpers$assertC4);
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC5 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self, _m)._.call(_babelHelpers$assertC5);
      fn === null || fn === void 0 || ((_ref5 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref5$self = _ref5.self, _m)._.call(_ref5$self));
      fn === null || fn === void 0 || ((_self4 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self) === null || _self4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self4$self = _self4.self, _m)._.call(_self4$self));
      fn === null || fn === void 0 || ((_self5 = (_ref12 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref12 === void 0 ? void 0 : _ref12.self) === null || _self5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self5$self = _self5.self, _m)._.call(_self5$self));
      fn === null || fn === void 0 || babelHelpers.assertClassBrand(Foo, _babelHelpers$assertC6 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf(), _m)._.call(_babelHelpers$assertC6);
      fn === null || fn === void 0 || ((_getSelf7 = (_ref6 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _getSelf7 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf7$call = _getSelf7.call(_ref6), _m)._.call(_getSelf7$call));
      fn === null || fn === void 0 || ((_ref7 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref7 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref7$getSelf = _ref7.getSelf(), _m)._.call(_ref7$getSelf));
      fn === null || fn === void 0 || ((_getSelf8 = (_ref13 = _ref8 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref13 === void 0 ? void 0 : _ref13.getSelf) === null || _getSelf8 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf8$call = _getSelf8.call(_ref8), _m)._.call(_getSelf8$call));
      fn === null || fn === void 0 || ((_getSelf9 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf()) === null || _getSelf9 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf9$self = _getSelf9.self, _m)._.call(_getSelf9$self));
      fn === null || fn === void 0 || ((_getSelf0 = (_getSelf12 = (_ref14 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _getSelf12 === void 0 ? void 0 : _getSelf12.call(_ref14)) === null || _getSelf0 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf0$self = _getSelf0.self, _m)._.call(_getSelf0$self));
      fn === null || fn === void 0 || ((_getSelf1 = (_ref15 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref15 === void 0 ? void 0 : _ref15.getSelf()) === null || _getSelf1 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf1$self = _getSelf1.self, _m)._.call(_getSelf1$self));
      fn === null || fn === void 0 || ((_getSelf10 = (_ref16 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref16 === void 0 || (_ref16$getSelf = _ref16.getSelf) === null || _ref16$getSelf === void 0 ? void 0 : _ref16$getSelf.call(_ref16)) === null || _getSelf10 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf10$self = _getSelf10.self, _m)._.call(_getSelf10$self));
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
