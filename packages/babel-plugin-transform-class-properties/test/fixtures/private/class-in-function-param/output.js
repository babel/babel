function f(C = ((_k, _Class, _x) => (_x = /*#__PURE__*/new WeakMap(), _k = k, _Class = class {
  constructor() {
    babelHelpers.classPrivateFieldInitSpec(this, _x, 1);
  }
  get() {
    return babelHelpers.classPrivateFieldGet2(_x, this);
  }
}, babelHelpers.defineProperty(_Class, "y", 2), babelHelpers.defineProperty(_Class, _k, 3), _Class))()) {
  return [new C().get(), C.y, C.k];
}
const g = (C = ((_Class2, _x2) => (_Class2 = class {
  static get() {
    return babelHelpers.assertClassBrand(_Class2, C, _x2)._;
  }
}, _x2 = {
  _: 1
}, _Class2))()) => C.get();
const o = {
  m(...[C = (_x3 => (_x3 = /*#__PURE__*/new WeakMap(), class {
    constructor() {
      babelHelpers.classPrivateFieldInitSpec(this, _x3, 1);
    }
    get() {
      return babelHelpers.classPrivateFieldGet2(_x3, this);
    }
  }))()]) {
    return new C().get();
  }
};
