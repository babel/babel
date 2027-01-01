let Foo = (_Foo => {
  "use strict";

  var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
  var _m = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("m");
  class Foo {
    static getSelf() {
      return Foo;
    }
    test() {
      var _o$Foo4, _o$Foo$self, _fn, _fn$Foo$self;
      var _o$Foo, _o$Foo2, _o$Foo3, _o$Foo$self$getSelf, _o$Foo$self$getSelf2, _fn$Foo$self$getSelf, _fn$Foo$self$getSelf2;
      const o = {
        Foo: Foo
      };
      const fn = function () {
        return o;
      };
      (Foo == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(Foo, _m)[_m].bind(Foo))();
      (Foo == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(Foo, _m)[_m].bind(Foo))().toString;
      (Foo == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(Foo, _m)[_m].bind(Foo))().toString();
      (o == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo = o.Foo, _m)[_m].bind(_o$Foo))();
      (o == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo2 = o.Foo, _m)[_m].bind(_o$Foo2))().toString;
      (o == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo3 = o.Foo, _m)[_m].bind(_o$Foo3))().toString();
      ((_o$Foo$self$getSelf = ((_o$Foo4 = o.Foo) == null ? void 0 : _o$Foo4.self.getSelf.bind(_o$Foo4.self))()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo$self$getSelf, _m)[_m].bind(_o$Foo$self$getSelf))();
      ((_o$Foo$self$getSelf2 = ((_o$Foo$self = o.Foo.self) == null ? void 0 : _o$Foo$self.getSelf.bind(_o$Foo$self))()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo$self$getSelf2, _m)[_m].bind(_o$Foo$self$getSelf2))();
      ((_fn$Foo$self$getSelf = ((_fn = fn()) == null || (_fn = _fn.Foo) == null ? void 0 : _fn.self.getSelf.bind(_fn.self))()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_fn$Foo$self$getSelf, _m)[_m].bind(_fn$Foo$self$getSelf))();
      ((_fn$Foo$self$getSelf2 = (fn == null || (_fn$Foo$self = fn().Foo.self) == null ? void 0 : _fn$Foo$self.getSelf.bind(_fn$Foo$self))()) == null ? void 0 : babelHelpers.classPrivateFieldLooseBase(_fn$Foo$self$getSelf2, _m)[_m].bind(_fn$Foo$self$getSelf2))();
    }
  }
  _Foo = Foo;
  Object.defineProperty(Foo, _x, {
    writable: true,
    value: 1
  });
  Foo.self = _Foo;
  Object.defineProperty(Foo, _m, {
    writable: true,
    value: function () {
      return babelHelpers.classPrivateFieldLooseBase(this, _x)[_x];
    }
  });
  return Foo;
})();
new Foo().test();
