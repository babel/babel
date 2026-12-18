var a = 1;
// The default value reads the rest parameter, not the outer `a`. It is in its
// TDZ, which transform-block-scoping does not keep (see
// rest-referenced-by-default-tdz).
function rest() {
  var b = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : a;
  for (var _len = arguments.length, _a = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    _a[_key - 1] = arguments[_key];
  }
  var a = _a;
  expect(b).toBeUndefined();
}
rest(undefined, 2);
function rest2() {
  var b = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : a;
  for (var _len2 = arguments.length, _a2 = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _a2[_key2 - 1] = arguments[_key2];
  }
  var a = _a2;
  expect(a[0]).toBe(2);
}
rest2(undefined, 2);
function rest3() {
  var b = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : a;
  for (var _len3 = arguments.length, _a3 = new Array(_len3 > 1 ? _len3 - 1 : 0), _key3 = 1; _key3 < _len3; _key3++) {
    _a3[_key3 - 1] = arguments[_key3];
  }
  var a = _a3;
  expect(a).toHaveLength(1);
}
rest3(undefined, 2);
