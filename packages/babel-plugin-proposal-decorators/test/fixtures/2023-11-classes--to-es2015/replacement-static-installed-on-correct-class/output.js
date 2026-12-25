var _Foo2;
let _initClass;
const dec = () => {};
let hasX, hasA, hasM;
let _Foo;
new (((_Class, _Foo3) => {
  "use strict";

  var _x = /*#__PURE__*/new WeakMap();
  var _A = /*#__PURE__*/new WeakMap();
  var _Class_brand = /*#__PURE__*/new WeakSet();
  var _B = /*#__PURE__*/new WeakMap();
  _Foo2 = (_Foo3 = class Foo {
    static get a() {
      return babelHelpers.classPrivateFieldGet2(_B, _Foo);
    }
    static set a(v) {
      babelHelpers.classPrivateFieldSet2(_B, _Foo, v);
    }
    static m() {}
  }, [_Foo, _initClass] = babelHelpers.applyDecs2311(_Foo3, [dec], []).c, _Foo3);
  function _get_a(_this) {
    return babelHelpers.classPrivateFieldGet2(_A, _Foo);
  }
  function _set_a(_this2, v) {
    babelHelpers.classPrivateFieldSet2(_A, _Foo, v);
  }
  function _m() {}
  return _Class = class extends babelHelpers.identity {
    constructor() {
      super(_Foo), babelHelpers.classPrivateMethodInitSpec(this, _Class_brand), babelHelpers.classPrivateFieldInitSpec(this, _x, void 0), babelHelpers.classPrivateFieldInitSpec(this, _A, void 0), babelHelpers.defineProperty(this, "x", void 0), babelHelpers.classPrivateFieldInitSpec(this, _B, void 0), this, (() => {
        hasX = o => _x.has(babelHelpers.checkInRHS(o));
        hasA = o => _Class_brand.has(babelHelpers.checkInRHS(o));
        hasM = o => _Class_brand.has(babelHelpers.checkInRHS(o));
      })(), _initClass();
    }
  }, babelHelpers.defineProperty(_Class, _Foo2, void 0), _Class;
})())();
