let Foo = (_Foo => {
  "use strict";

  class Foo {
    static getSelf() {
      return this;
    }
    static test() {
      var _deep$very$o, _deep$very$o2, _deep$very$o3, _ref7, _ref8, _ref9, _ref0, _ref1, _ref10, _ref10$getSelf, _ref11, _ref12, _ref13, _ref14, _ref14$getSelf, _fnDeep$very$o, _fnDeep$very$o2, _fnDeep$very$o3, _ref15, _ref16, _ref17, _ref18, _ref19, _ref20, _ref20$getSelf, _ref21, _ref22, _ref23, _ref24, _ref24$getSelf;
      var _o$Foo, _o$Foo2, _o$Foo3, _deep$very$o$Foo, _deep$very$o$Foo2, _deep$very$o$Foo3, _ref, _ref2, _self2, _self3, _self$self, _ref3, _babelHelpers$assertC, _call, _getSelf, _getSelf2, _self4, _babelHelpers$assertC2, _call$self, _getSelf$self, _getSelf$self2, _fn$Foo, _fn$Foo2, _fn$Foo3, _fnDeep$very$o$Foo, _fnDeep$very$o$Foo2, _fnDeep$very$o$Foo3, _ref4, _ref5, _self5, _self6, _self$self2, _ref6, _babelHelpers$assertC3, _call2, _getSelf3, _getSelf4, _self7, _babelHelpers$assertC4, _call$self2, _getSelf$self3, _getSelf$self4;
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
      Foo === null || Foo === void 0 ? void 0 : _m._.call(Foo);
      Foo === null || Foo === void 0 ? void 0 : _m._.call(Foo).toString;
      Foo === null || Foo === void 0 ? void 0 : _m._.call(Foo).toString();
      (_o$Foo = o === null || o === void 0 ? void 0 : o.Foo) === null || _o$Foo === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo, _m)._.call(_o$Foo);
      (_o$Foo2 = o === null || o === void 0 ? void 0 : o.Foo) === null || _o$Foo2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo2, _m)._.call(_o$Foo2).toString;
      (_o$Foo3 = o === null || o === void 0 ? void 0 : o.Foo) === null || _o$Foo3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _o$Foo3, _m)._.call(_o$Foo3).toString();
      (_deep$very$o$Foo = deep === null || deep === void 0 || (_deep$very$o = deep.very.o) === null || _deep$very$o === void 0 ? void 0 : _deep$very$o.Foo) === null || _deep$very$o$Foo === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o$Foo, _m)._.call(_deep$very$o$Foo);
      (_deep$very$o$Foo2 = deep === null || deep === void 0 || (_deep$very$o2 = deep.very.o) === null || _deep$very$o2 === void 0 ? void 0 : _deep$very$o2.Foo) === null || _deep$very$o$Foo2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o$Foo2, _m)._.call(_deep$very$o$Foo2).toString;
      (_deep$very$o$Foo3 = deep === null || deep === void 0 || (_deep$very$o3 = deep.very.o) === null || _deep$very$o3 === void 0 ? void 0 : _deep$very$o3.Foo) === null || _deep$very$o$Foo3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _deep$very$o$Foo3, _m)._.call(_deep$very$o$Foo3).toString();
      (_ref = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref, _m)._.call(_ref);
      (_ref2 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self) === null || _ref2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref2, _m)._.call(_ref2);
      (_self2 = (_ref7 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref7 === void 0 ? void 0 : _ref7.self) === null || _self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self2, _m)._.call(_self2);
      (_self3 = (_ref8 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.self) === null || _ref8 === void 0 ? void 0 : _ref8.self) === null || _self3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self3, _m)._.call(_self3);
      (_self$self = (_ref9 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref9 === void 0 || (_ref9 = _ref9.self) === null || _ref9 === void 0 ? void 0 : _ref9.self) === null || _self$self === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self$self, _m)._.call(_self$self);
      (_ref3 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf()) === null || _ref3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref3, _m)._.call(_ref3);
      (_call = (_ref0 = o === null || o === void 0 ? void 0 : (_babelHelpers$assertC = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _ref0 === void 0 ? void 0 : _ref0.call(_babelHelpers$assertC)) === null || _call === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call, _m)._.call(_call);
      (_getSelf = (_ref1 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref1 === void 0 ? void 0 : _ref1.getSelf()) === null || _getSelf === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf, _m)._.call(_getSelf);
      (_getSelf2 = (_ref10 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref10 === void 0 || (_ref10$getSelf = _ref10.getSelf) === null || _ref10$getSelf === void 0 ? void 0 : _ref10$getSelf.call(_ref10)) === null || _getSelf2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf2, _m)._.call(_getSelf2);
      (_self4 = (_ref11 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._.getSelf()) === null || _ref11 === void 0 ? void 0 : _ref11.self) === null || _self4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self4, _m)._.call(_self4);
      (_call$self = (_ref12 = o === null || o === void 0 ? void 0 : (_babelHelpers$assertC2 = babelHelpers.assertClassBrand(Foo, o.Foo, _self)._).getSelf) === null || _ref12 === void 0 || (_ref12 = _ref12.call(_babelHelpers$assertC2)) === null || _ref12 === void 0 ? void 0 : _ref12.self) === null || _call$self === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call$self, _m)._.call(_call$self);
      (_getSelf$self = (_ref13 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref13 === void 0 || (_ref13 = _ref13.getSelf()) === null || _ref13 === void 0 ? void 0 : _ref13.self) === null || _getSelf$self === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$self, _m)._.call(_getSelf$self);
      (_getSelf$self2 = (_ref14 = o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o.Foo, _self)._) === null || _ref14 === void 0 || (_ref14$getSelf = _ref14.getSelf) === null || _ref14$getSelf === void 0 || (_ref14$getSelf = _ref14$getSelf.call(_ref14)) === null || _ref14$getSelf === void 0 ? void 0 : _ref14$getSelf.self) === null || _getSelf$self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$self2, _m)._.call(_getSelf$self2);
      (_fn$Foo = fn === null || fn === void 0 ? void 0 : fn().Foo) === null || _fn$Foo === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo, _m)._.call(_fn$Foo);
      (_fn$Foo2 = fn === null || fn === void 0 ? void 0 : fn().Foo) === null || _fn$Foo2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo2, _m)._.call(_fn$Foo2).toString;
      (_fn$Foo3 = fn === null || fn === void 0 ? void 0 : fn().Foo) === null || _fn$Foo3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fn$Foo3, _m)._.call(_fn$Foo3).toString();
      (_fnDeep$very$o$Foo = fnDeep === null || fnDeep === void 0 || (_fnDeep$very$o = fnDeep().very.o) === null || _fnDeep$very$o === void 0 ? void 0 : _fnDeep$very$o.Foo) === null || _fnDeep$very$o$Foo === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o$Foo, _m)._.call(_fnDeep$very$o$Foo);
      (_fnDeep$very$o$Foo2 = fnDeep === null || fnDeep === void 0 || (_fnDeep$very$o2 = fnDeep().very.o) === null || _fnDeep$very$o2 === void 0 ? void 0 : _fnDeep$very$o2.Foo) === null || _fnDeep$very$o$Foo2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o$Foo2, _m)._.call(_fnDeep$very$o$Foo2).toString;
      (_fnDeep$very$o$Foo3 = fnDeep === null || fnDeep === void 0 || (_fnDeep$very$o3 = fnDeep().very.o) === null || _fnDeep$very$o3 === void 0 ? void 0 : _fnDeep$very$o3.Foo) === null || _fnDeep$very$o$Foo3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _fnDeep$very$o$Foo3, _m)._.call(_fnDeep$very$o$Foo3).toString();
      (_ref4 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref4, _m)._.call(_ref4);
      (_ref5 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self) === null || _ref5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref5, _m)._.call(_ref5);
      (_self5 = (_ref15 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref15 === void 0 ? void 0 : _ref15.self) === null || _self5 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self5, _m)._.call(_self5);
      (_self6 = (_ref16 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.self) === null || _ref16 === void 0 ? void 0 : _ref16.self) === null || _self6 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self6, _m)._.call(_self6);
      (_self$self2 = (_ref17 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref17 === void 0 || (_ref17 = _ref17.self) === null || _ref17 === void 0 ? void 0 : _ref17.self) === null || _self$self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self$self2, _m)._.call(_self$self2);
      (_ref6 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf()) === null || _ref6 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref6, _m)._.call(_ref6);
      (_call2 = (_ref18 = fn === null || fn === void 0 ? void 0 : (_babelHelpers$assertC3 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _ref18 === void 0 ? void 0 : _ref18.call(_babelHelpers$assertC3)) === null || _call2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call2, _m)._.call(_call2);
      (_getSelf3 = (_ref19 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref19 === void 0 ? void 0 : _ref19.getSelf()) === null || _getSelf3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf3, _m)._.call(_getSelf3);
      (_getSelf4 = (_ref20 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref20 === void 0 || (_ref20$getSelf = _ref20.getSelf) === null || _ref20$getSelf === void 0 ? void 0 : _ref20$getSelf.call(_ref20)) === null || _getSelf4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf4, _m)._.call(_getSelf4);
      (_self7 = (_ref21 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._.getSelf()) === null || _ref21 === void 0 ? void 0 : _ref21.self) === null || _self7 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _self7, _m)._.call(_self7);
      (_call$self2 = (_ref22 = fn === null || fn === void 0 ? void 0 : (_babelHelpers$assertC4 = babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._).getSelf) === null || _ref22 === void 0 || (_ref22 = _ref22.call(_babelHelpers$assertC4)) === null || _ref22 === void 0 ? void 0 : _ref22.self) === null || _call$self2 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _call$self2, _m)._.call(_call$self2);
      (_getSelf$self3 = (_ref23 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref23 === void 0 || (_ref23 = _ref23.getSelf()) === null || _ref23 === void 0 ? void 0 : _ref23.self) === null || _getSelf$self3 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$self3, _m)._.call(_getSelf$self3);
      (_getSelf$self4 = (_ref24 = fn === null || fn === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, fn().Foo, _self)._) === null || _ref24 === void 0 || (_ref24$getSelf = _ref24.getSelf) === null || _ref24$getSelf === void 0 || (_ref24$getSelf = _ref24$getSelf.call(_ref24)) === null || _ref24$getSelf === void 0 ? void 0 : _ref24$getSelf.self) === null || _getSelf$self4 === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _getSelf$self4, _m)._.call(_getSelf$self4);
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
