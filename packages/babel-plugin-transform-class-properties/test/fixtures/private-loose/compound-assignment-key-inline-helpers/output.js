function _classPrivateFieldLooseBase(e, t) { if (!{}.hasOwnProperty.call(e, t)) throw new TypeError("attempted to use private field on non-instance"); return e; }
var e = 0;
function _classPrivateFieldLooseKey(r) { return "__private_" + e++ + "_" + r; }
var _x = /*#__PURE__*/_classPrivateFieldLooseKey("x");
class Foo {
  constructor() {
    Object.defineProperty(this, _x, {
      writable: true,
      value: 1
    });
  }
  test(other) {
    var _classPrivateFieldLoo, _classPrivateFieldLoo2, _classPrivateFieldLoo3, _classPrivateFieldLoo4;
    (_classPrivateFieldLoo = _classPrivateFieldLooseBase(this, _x))[_x] ?? (_classPrivateFieldLoo[_x] = 2);
    (_classPrivateFieldLoo2 = _classPrivateFieldLooseBase(this, _x))[_x] && (_classPrivateFieldLoo2[_x] = 3);
    (_classPrivateFieldLoo3 = _classPrivateFieldLooseBase(this, _x))[_x] = Math.pow(_classPrivateFieldLoo3[_x], 2);
    (_classPrivateFieldLoo4 = _classPrivateFieldLooseBase(other, _x))[_x] = Math.pow(_classPrivateFieldLoo4[_x], 2);
  }
}
