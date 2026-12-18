const _excluded = ["a"];
function f(_ref, _c = void 0, _ref2?: number) {
  let {
      a = b
    } = _ref,
    r = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let c = _c === void 0 ? g() : _c;
  let b = _ref2;
}
