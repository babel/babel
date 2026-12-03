function f(opts: {
  arguments: string[];
}) {
  for (var _len = arguments.length, rest = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    rest[_key - 1] = arguments[_key];
  }
  return rest;
}
function g(run: typeof eval) {
  let b = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : 1;
  for (var _len2 = arguments.length, rest = new Array(_len2 > 2 ? _len2 - 2 : 0), _key2 = 2; _key2 < _len2; _key2++) {
    rest[_key2 - 2] = arguments[_key2];
  }
  return rest;
}
