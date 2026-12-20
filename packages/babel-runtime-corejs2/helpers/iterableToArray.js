var _Symbol = require("core-js/library/fn/symbol/index.js");
var _Symbol$iterator = require("core-js/library/fn/symbol/iterator.js");
var _Array$isArray = require("core-js/library/fn/array/is-array.js");
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol && r[_Symbol$iterator] || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && [][_Symbol$iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    for (var o, l = [], n = t.call(r); !(o = n.next()).done;) l.push(e && -1 !== e.indexOf(l.length) ? void 0 : o.value);
    return l;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;