class C {
  static #x = 1;
  static m(_ref, _y = void 0, ...rest) {
    let x = _ref.#x;
    let y = _y === void 0 ? x : _y;
  }
}
