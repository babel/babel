var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
class Foo {
  constructor() {
    Object.defineProperty(this, _x, {
      writable: true,
      value: 1
    });
  }
  test(other) {
    var _babelHelpers$classPr, _babelHelpers$classPr2, _babelHelpers$classPr3, _babelHelpers$classPr4;
    (_babelHelpers$classPr = babelHelpers.classPrivateFieldLooseBase(this, _x))[_x] ?? (_babelHelpers$classPr[_x] = 2);
    (_babelHelpers$classPr2 = babelHelpers.classPrivateFieldLooseBase(this, _x))[_x] && (_babelHelpers$classPr2[_x] = 3);
    (_babelHelpers$classPr3 = babelHelpers.classPrivateFieldLooseBase(this, _x))[_x] = Math.pow(_babelHelpers$classPr3[_x], 2);
    (_babelHelpers$classPr4 = babelHelpers.classPrivateFieldLooseBase(other, _x))[_x] = Math.pow(_babelHelpers$classPr4[_x], 2);
  }
}
