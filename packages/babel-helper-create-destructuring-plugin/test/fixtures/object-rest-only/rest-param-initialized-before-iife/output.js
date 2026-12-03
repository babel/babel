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
function h(_ref2, _j = void 0, ...k) {
  let i = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref2), _ref2)), []);
  let j = _j === void 0 ? id(() => k) : _j;
  return function (k) {
    var k = [];
    return j();
  }(k);
}
function gen(_ref3, _n = void 0, ...m) {
  let l = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref3), _ref3)), []);
  let n = _n === void 0 ? g() : _n;
  return function* () {
    yield [n, m];
  }();
}
function k(_ref4 = void 0, ..._ref5) {
  let _ref6 = _ref4 === void 0 ? {} : _ref4,
    d = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref6), _ref6)), []);
  let [x] = _ref5;
  return function (x) {
    var x = 5;
    return x;
  }(x);
}
function m(_ref7 = void 0, ..._ref8) {
  let _ref9 = _ref7 === void 0 ? {} : _ref7,
    d = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref9), _ref9)), []);
  let [y, z = () => y] = _ref8;
  return function (y) {
    var y = 6;
    return [y, z()];
  }(y);
}
