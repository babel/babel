function outer() {
  return (_ref, ..._ref2) => {
    let y = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
    let [r] = _ref2;
    return [y, r];
  };
}
class C {
  f = (_ref3, ..._ref4) => {
    let y = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
    let [a] = _ref4;
    return [y, a];
  };
}
