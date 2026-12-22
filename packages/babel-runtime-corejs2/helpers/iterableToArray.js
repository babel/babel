var _Symbol = require("core-js/library/fn/symbol/index.js");
var _Symbol$iterator = require("core-js/library/fn/symbol/iterator.js");
var _Array$isArray = require("core-js/library/fn/array/is-array.js");
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol,
    l = "@@iterator",
    a = t && _Symbol$iterator,
    o = t && r[_Symbol$iterator] || r[l];
  if (_Array$isArray(r) && (null == o ? !t || Object(a) === a || !""[a] : o === (t && ([].values || [][a]) || [][l]))) return r;
  if (null != o) {
    for (var n = [], i = o.call(r); !(a = i.next()).done;) n.push(e && -1 !== e.indexOf(n.length) ? void 0 : a.value);
    return n;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;