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
      var _ref9, _ref0, _ref1, _ref10, _ref11, _ref12, _ref13, _ref14, _ref15, _ref16, _ref17, _ref18, _ref19, _ref20, _ref21, _ref22, _ref23, _ref24, _ref25, _ref26, _ref27, _ref28, _ref29, _ref30, _ref31, _ref32, _ref33, _ref34, _ref35, _ref36, _ref37, _ref38, _ref39, _ref40, _ref41, _ref42, _ref43, _ref44, _ref45, _ref46, _getSelf11, _ref47, _ref48, _ref49, _ref50, _ref51, _ref52, _ref53, _ref54, _ref55, _ref56, _ref57, _ref58, _ref59, _ref60, _ref61, _ref62, _ref63, _ref64, _ref65, _ref66, _ref67, _ref68, _ref69, _ref70, _ref71, _ref72, _ref73, _ref74, _ref75, _ref76, _ref77, _ref78, _ref79, _ref80, _ref81, _ref82, _ref83, _ref84, _ref85, _ref86, _ref87, _ref88, _ref89, _getSelf12, _ref90, _ref91, _ref92, _ref93, _ref94, _ref95, _ref96, _ref97, _ref98;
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
      (_ref9 = (_ref0 = babelHelpers.classPrivateFieldLooseBase(Foo, _m))[_m]) == null || _ref9.call(_ref0);
      (_ref1 = (_ref10 = babelHelpers.classPrivateFieldLooseBase(Foo, _m))[_m]) == null || _ref1.call(_ref10).toString;
      (_ref11 = (_ref12 = babelHelpers.classPrivateFieldLooseBase(Foo, _m))[_m]) == null || _ref11.call(_ref12).toString();
      o == null || ((_ref13 = (_ref14 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _m))[_m]) == null ? void 0 : _ref13.call(_ref14));
      o == null || ((_ref15 = (_ref16 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _m))[_m]) == null ? void 0 : _ref15.call(_ref16).toString);
      o == null || ((_ref17 = (_ref18 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _m))[_m]) == null ? void 0 : _ref17.call(_ref18).toString());
      (_deep$very$o = deep == null ? void 0 : deep.very.o) == null || ((_ref19 = (_ref20 = babelHelpers.classPrivateFieldLooseBase(_deep$very$o.Foo, _m))[_m]) == null ? void 0 : _ref19.call(_ref20));
      (_deep$very$o2 = deep == null ? void 0 : deep.very.o) == null || ((_ref21 = (_ref22 = babelHelpers.classPrivateFieldLooseBase(_deep$very$o2.Foo, _m))[_m]) == null ? void 0 : _ref21.call(_ref22).toString);
      (_deep$very$o3 = deep == null ? void 0 : deep.very.o) == null || ((_ref23 = (_ref24 = babelHelpers.classPrivateFieldLooseBase(_deep$very$o3.Foo, _m))[_m]) == null ? void 0 : _ref23.call(_ref24).toString());
      o == null || ((_ref25 = (_ref26 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self], _m))[_m]) == null ? void 0 : _ref25.call(_ref26));
      o == null || ((_ref27 = (_ref28 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self, _m))[_m]) == null ? void 0 : _ref27.call(_ref28));
      o == null || ((_ref = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : (_ref29 = (_ref30 = babelHelpers.classPrivateFieldLooseBase(_ref.self, _m))[_m]) == null ? void 0 : _ref29.call(_ref30));
      o == null || ((_self2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].self) == null ? void 0 : (_ref31 = (_ref32 = babelHelpers.classPrivateFieldLooseBase(_self2.self, _m))[_m]) == null ? void 0 : _ref31.call(_ref32));
      o == null || ((_self3 = (_ref33 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref33.self) == null ? void 0 : (_ref34 = (_ref35 = babelHelpers.classPrivateFieldLooseBase(_self3.self, _m))[_m]) == null ? void 0 : _ref34.call(_ref35));
      o == null || ((_ref36 = (_ref37 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf(), _m))[_m]) == null ? void 0 : _ref36.call(_ref37));
      o == null || ((_getSelf = (_ref2 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null ? void 0 : (_ref38 = (_ref39 = babelHelpers.classPrivateFieldLooseBase(_getSelf.call(_ref2), _m))[_m]) == null ? void 0 : _ref38.call(_ref39));
      o == null || ((_ref3 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : (_ref40 = (_ref41 = babelHelpers.classPrivateFieldLooseBase(_ref3.getSelf(), _m))[_m]) == null ? void 0 : _ref40.call(_ref41));
      o == null || ((_getSelf2 = (_ref42 = _ref4 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref42.getSelf) == null ? void 0 : (_ref43 = (_ref44 = babelHelpers.classPrivateFieldLooseBase(_getSelf2.call(_ref4), _m))[_m]) == null ? void 0 : _ref43.call(_ref44));
      o == null || ((_getSelf3 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self].getSelf()) == null ? void 0 : (_ref45 = (_ref46 = babelHelpers.classPrivateFieldLooseBase(_getSelf3.self, _m))[_m]) == null ? void 0 : _ref45.call(_ref46));
      o == null || ((_getSelf4 = (_getSelf11 = (_ref47 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]).getSelf) == null ? void 0 : _getSelf11.call(_ref47)) == null ? void 0 : (_ref48 = (_ref49 = babelHelpers.classPrivateFieldLooseBase(_getSelf4.self, _m))[_m]) == null ? void 0 : _ref48.call(_ref49));
      o == null || ((_getSelf5 = (_ref50 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null ? void 0 : _ref50.getSelf()) == null ? void 0 : (_ref51 = (_ref52 = babelHelpers.classPrivateFieldLooseBase(_getSelf5.self, _m))[_m]) == null ? void 0 : _ref51.call(_ref52));
      o == null || ((_getSelf6 = (_ref53 = babelHelpers.classPrivateFieldLooseBase(o.Foo, _self)[_self]) == null || _ref53.getSelf == null ? void 0 : _ref53.getSelf()) == null ? void 0 : (_ref54 = (_ref55 = babelHelpers.classPrivateFieldLooseBase(_getSelf6.self, _m))[_m]) == null ? void 0 : _ref54.call(_ref55));
      fn == null || ((_ref56 = (_ref57 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m))[_m]) == null ? void 0 : _ref56.call(_ref57));
      fn == null || ((_ref58 = (_ref59 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m))[_m]) == null ? void 0 : _ref58.call(_ref59).toString);
      fn == null || ((_ref60 = (_ref61 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _m))[_m]) == null ? void 0 : _ref60.call(_ref61).toString());
      (_fnDeep$very$o = fnDeep == null ? void 0 : fnDeep().very.o) == null || ((_ref62 = (_ref63 = babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o.Foo, _m))[_m]) == null ? void 0 : _ref62.call(_ref63));
      (_fnDeep$very$o2 = fnDeep == null ? void 0 : fnDeep().very.o) == null || ((_ref64 = (_ref65 = babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o2.Foo, _m))[_m]) == null ? void 0 : _ref64.call(_ref65).toString);
      (_fnDeep$very$o3 = fnDeep == null ? void 0 : fnDeep().very.o) == null || ((_ref66 = (_ref67 = babelHelpers.classPrivateFieldLooseBase(_fnDeep$very$o3.Foo, _m))[_m]) == null ? void 0 : _ref66.call(_ref67).toString());
      fn == null || ((_ref68 = (_ref69 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self], _m))[_m]) == null ? void 0 : _ref68.call(_ref69));
      fn == null || ((_ref70 = (_ref71 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self, _m))[_m]) == null ? void 0 : _ref70.call(_ref71));
      fn == null || ((_ref5 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : (_ref72 = (_ref73 = babelHelpers.classPrivateFieldLooseBase(_ref5.self, _m))[_m]) == null ? void 0 : _ref72.call(_ref73));
      fn == null || ((_self4 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].self) == null ? void 0 : (_ref74 = (_ref75 = babelHelpers.classPrivateFieldLooseBase(_self4.self, _m))[_m]) == null ? void 0 : _ref74.call(_ref75));
      fn == null || ((_self5 = (_ref76 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref76.self) == null ? void 0 : (_ref77 = (_ref78 = babelHelpers.classPrivateFieldLooseBase(_self5.self, _m))[_m]) == null ? void 0 : _ref77.call(_ref78));
      fn == null || ((_ref79 = (_ref80 = babelHelpers.classPrivateFieldLooseBase(babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf(), _m))[_m]) == null ? void 0 : _ref79.call(_ref80));
      fn == null || ((_getSelf7 = (_ref6 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null ? void 0 : (_ref81 = (_ref82 = babelHelpers.classPrivateFieldLooseBase(_getSelf7.call(_ref6), _m))[_m]) == null ? void 0 : _ref81.call(_ref82));
      fn == null || ((_ref7 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : (_ref83 = (_ref84 = babelHelpers.classPrivateFieldLooseBase(_ref7.getSelf(), _m))[_m]) == null ? void 0 : _ref83.call(_ref84));
      fn == null || ((_getSelf8 = (_ref85 = _ref8 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref85.getSelf) == null ? void 0 : (_ref86 = (_ref87 = babelHelpers.classPrivateFieldLooseBase(_getSelf8.call(_ref8), _m))[_m]) == null ? void 0 : _ref86.call(_ref87));
      fn == null || ((_getSelf9 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self].getSelf()) == null ? void 0 : (_ref88 = (_ref89 = babelHelpers.classPrivateFieldLooseBase(_getSelf9.self, _m))[_m]) == null ? void 0 : _ref88.call(_ref89));
      fn == null || ((_getSelf0 = (_getSelf12 = (_ref90 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]).getSelf) == null ? void 0 : _getSelf12.call(_ref90)) == null ? void 0 : (_ref91 = (_ref92 = babelHelpers.classPrivateFieldLooseBase(_getSelf0.self, _m))[_m]) == null ? void 0 : _ref91.call(_ref92));
      fn == null || ((_getSelf1 = (_ref93 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null ? void 0 : _ref93.getSelf()) == null ? void 0 : (_ref94 = (_ref95 = babelHelpers.classPrivateFieldLooseBase(_getSelf1.self, _m))[_m]) == null ? void 0 : _ref94.call(_ref95));
      fn == null || ((_getSelf10 = (_ref96 = babelHelpers.classPrivateFieldLooseBase(fn().Foo, _self)[_self]) == null || _ref96.getSelf == null ? void 0 : _ref96.getSelf()) == null ? void 0 : (_ref97 = (_ref98 = babelHelpers.classPrivateFieldLooseBase(_getSelf10.self, _m))[_m]) == null ? void 0 : _ref97.call(_ref98));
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
