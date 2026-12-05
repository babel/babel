function f() {
  arguments = function () {
    "use strict";

    return arguments;
  }.apply(void 0, arguments);
  for (var _len = arguments.length, _ref = new Array(_len), _key = 0; _key < _len; _key++) {
    _ref[_key] = arguments[_key];
  }
  var [a] = _ref;
  eval("");
  {
    let a;
    {
      function a() {}
    }
  }
  return typeof a;
}
function g() {
  arguments = function () {
    "use strict";

    return arguments;
  }.apply(void 0, arguments);
  var x = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : babelHelpers.setFunctionName(() => a, "x");
  for (var _len2 = arguments.length, _a = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
    _a[_key2 - 1] = arguments[_key2];
  }
  var a = _a;
  eval("");
  {
    let a;
    {
      function a() {}
    }
  }
  return [typeof a, typeof x()];
}
