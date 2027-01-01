let Foo = (_Foo => {
  "use strict";

  var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
  var _m = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("m");
  var _self = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("self");
  class Foo {
    static getSelf() {
      return this;
    }
    static test() {
      var _ref9, _ref0, _getSelf11, _ref1, _ref10, _ref11, _ref12, _ref13, _getSelf12, _ref14, _ref15, _ref16;
      var _deep$very$o, _deep$very$o2, _deep$very$o3, _ref, _self2, _self3, _getSelf, _ref2, _ref3, _getSelf2, _ref4, _getSelf3, _getSelf4, _getSelf5, _getSelf6, _fnDeep$very$o, _fnDeep$very$o2, _fnDeep$very$o3, _ref5, _self4, _self5, _getSelf7, _ref6, _ref7, _getSelf8, _ref8, _getSelf9, _getSelf0, _getSelf1, _getSelf10;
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
      o == null || babelHelpers.classPrivateFieldLooseBase(o.Foo, _m)[_m]();
      o == null || babelHelpers.classPrivateFieldLooseBase(o.Foo, _m)[_m]().toString;
      o == null || babelHelpers.classPrivateFieldLooseBase(o.Foo, _m)[_m]().toString();
      (_deep$very$o = deep == null ? void 0 : deep.very.o) == null || babelHelpers.classPrivateFieldLooseBase(_deep$very$o.Foo, _m)[_m]();
      (_deep$very$o2 = deep == null ? void 0 : deep.very.o) == null || babelHelpers.classPrivateFieldLooseBase(_deep$very$o2.Foo, _m)[_m]().toString;
      (_deep$very$o3 = deep == null ? void 0 : deep.very.o) == null || babelHelpers.classPrivateFieldLooseBase(_deep$very$o3.Foo, _m)[_m]().toString();
      o == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self], _m)[_m]();
      o == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self, _m)[_m]();
      o == null || ((_ref = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_ref.self, _m)[_m]());
      o == null || ((_self2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_self2.self, _m)[_m]());
      o == null || ((_self3 = (_ref9 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref9.self) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_self3.self, _m)[_m]());
      o == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf(), _m)[_m]();
      o == null || ((_getSelf = (_ref2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf.call(_ref2), _m)[_m]());
      o == null || ((_ref3 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_ref3.getSelf(), _m)[_m]());
      o == null || ((_getSelf2 = (_ref0 = _ref4 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref0.getSelf) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf2.call(_ref4), _m)[_m]());
      o == null || ((_getSelf3 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf3.self, _m)[_m]());
      o == null || ((_getSelf4 = (_getSelf11 = (_ref1 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null ? void 0 : _getSelf11.call(_ref1)) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf4.self, _m)[_m]());
      o == null || ((_getSelf5 = (_ref10 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref10.getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf5.self, _m)[_m]());
      o == null || ((_getSelf6 = (_ref11 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || _ref11.getSelf == null ? void 0 : _ref11.getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf6.self, _m)[_m]());
      fn == null || babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m)[_m]();
      fn == null || babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m)[_m]().toString;
      fn == null || babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m)[_m]().toString();
      (_fnDeep$very$o = fnDeep == null ? void 0 : fnDeep().very.o) == null || babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o.Foo, _m)[_m]();
      (_fnDeep$very$o2 = fnDeep == null ? void 0 : fnDeep().very.o) == null || babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o2.Foo, _m)[_m]().toString;
      (_fnDeep$very$o3 = fnDeep == null ? void 0 : fnDeep().very.o) == null || babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o3.Foo, _m)[_m]().toString();
      fn == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self], _m)[_m]();
      fn == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self, _m)[_m]();
      fn == null || ((_ref5 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_ref5.self, _m)[_m]());
      fn == null || ((_self4 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_self4.self, _m)[_m]());
      fn == null || ((_self5 = (_ref12 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref12.self) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_self5.self, _m)[_m]());
      fn == null || babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf(), _m)[_m]();
      fn == null || ((_getSelf7 = (_ref6 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf7.call(_ref6), _m)[_m]());
      fn == null || ((_ref7 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_ref7.getSelf(), _m)[_m]());
      fn == null || ((_getSelf8 = (_ref13 = _ref8 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref13.getSelf) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf8.call(_ref8), _m)[_m]());
      fn == null || ((_getSelf9 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf9.self, _m)[_m]());
      fn == null || ((_getSelf0 = (_getSelf12 = (_ref14 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null ? void 0 : _getSelf12.call(_ref14)) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf0.self, _m)[_m]());
      fn == null || ((_getSelf1 = (_ref15 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref15.getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf1.self, _m)[_m]());
      fn == null || ((_getSelf10 = (_ref16 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || _ref16.getSelf == null ? void 0 : _ref16.getSelf()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_getSelf10.self, _m)[_m]());
    }
  }
  _Foo = Foo;
  Object.defineProperty(Foo, _x, {
    writable: true,
    value: 1
  });
  Object.defineProperty(Foo, _m, {
    writable: true,
    value: function () {
      return babelHelpers.classPrivateFieldLooseBase(this, _x)[_x];
    }
  });
  Object.defineProperty(Foo, _self, {
    writable: true,
    value: _Foo
  });
  Foo.self = _Foo;
  return Foo;
})();
Foo.test();
