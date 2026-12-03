function f(_ref: {
  [key: string]: number;
}, _b = void 0) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  let b: typeof a = _b === void 0 ? a : _b;
}
function g<T extends object>(_ref2: T, _ref3: T[]) {
  let a = babelHelpers.objectWithoutProperties(babelHelpers.extends(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  let [b] = _ref3;
}
