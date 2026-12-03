class C {
  static #x = 1;
  static m() {
    return (_ref, _y = void 0, _z = void 0) => {
      let x = _ref.#x;
      let y = _y === void 0 ? g() : _y;
      let z = _z === void 0 ? x : _z;
      return this;
    };
  }
}
