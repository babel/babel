function f() {
  arguments = function () {
    "use strict";

    return arguments;
  }.apply(void 0, arguments);
  var _arguments2 = arguments;
  let _arguments = Array.prototype.slice.call(arguments);
  let q = _arguments.length > 0 && _arguments[0] !== undefined ? _arguments[0] : eval("1");
  let [_ref = (0, () => m)] = _arguments.length > 1 && _arguments[1] !== undefined ? _arguments[1] : [],
    m = babelHelpers.objectWithoutProperties(Object.assign(Object.create(null), (babelHelpers.objectDestructuringEmpty(_ref), _ref)), []);
  return function () {
    return [q, _arguments2[0], _arguments2.length];
  }();
}
