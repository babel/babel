const _excluded = ["a"];
function f(_ref, _c = void 0, ...args) {
  let {
      a
    } = _ref,
    b = babelHelpers.objectWithoutProperties(_ref, _excluded);
  let c = _c === void 0 ? g() : _c;
  var args = args.concat(1);
  return args;
}
function h(_ref2, _j = void 0, ..._ref3) {
  let i = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  let j = _j === void 0 ? id(() => k) : _j;
  let k = _ref3;
  return function (k) {
    var k = [];
    return j();
  }(k);
}
function gen(_ref4, _n = void 0, ...m) {
  let l = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref4), _ref4)), []);
  let n = _n === void 0 ? g() : _n;
  return function* () {
    yield [n, m];
  }();
}
function k(_ref5 = void 0, ..._ref6) {
  let _ref7 = _ref5 === void 0 ? {} : _ref5,
    d = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref7), _ref7)), []);
  let [x] = _ref6;
  return function (x) {
    var x = 5;
    return x;
  }(x);
}
function m(_ref8 = void 0, ..._ref9) {
  let _ref0 = _ref8 === void 0 ? {} : _ref8,
    d = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref0), _ref0)), []);
  let [y, z = () => y] = _ref9;
  return function (y) {
    var y = 6;
    return [y, z()];
  }(y);
}
