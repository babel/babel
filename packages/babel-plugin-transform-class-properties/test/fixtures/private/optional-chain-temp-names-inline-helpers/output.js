function _classPrivateFieldInitSpec(t, i, a) { _checkPrivateRedeclaration(t, i), i.set(t, a); }
function _checkPrivateRedeclaration(e, t) { if (t.has(e)) throw new TypeError("Cannot initialize the same private elements twice on an object"); }
function _classPrivateFieldGet(e, r) { return e.get(_assertClassBrand(e, r)); }
function _assertClassBrand(e, t, n) { if ("function" == typeof e ? e === t : e.has(t)) return arguments.length < 3 ? t : n; throw new TypeError("Private element is not present on this object"); }
var _x = /*#__PURE__*/new WeakMap();
class Foo {
  constructor() {
    _classPrivateFieldInitSpec(this, _x, void 0);
  }
  static test(o, fn) {
    var _fn, _ref, _ref2, _c, _c$d, _ref3, _ref4;
    (_ref = _classPrivateFieldGet(_x, o)) === null || _ref === void 0 || _ref.a;
    (_ref2 = _classPrivateFieldGet(_x, o)) === null || _ref2 === void 0 || _ref2.b();
    (_c = _classPrivateFieldGet(_x, o).c) === null || _c === void 0 || (_c$d = _c.d) === null || _c$d === void 0 || _c$d.call(_c);
    ((_ref3 = _classPrivateFieldGet(_x, o)) === null || _ref3 === void 0 ? void 0 : _ref3.e.bind(_ref3))();
    (_fn = fn()) === null || _fn === void 0 || ((_ref4 = _classPrivateFieldGet(_x, _fn.f)) === null || _ref4 === void 0 ? void 0 : _ref4.g.h());
  }
}
