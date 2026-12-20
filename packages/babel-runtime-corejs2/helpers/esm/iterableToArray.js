import _Symbol from "core-js/library/fn/symbol/index.js";
import _Symbol$iterator from "core-js/library/fn/symbol/iterator.js";
import _Array$isArray from "core-js/library/fn/array/is-array.js";
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol && r[_Symbol$iterator] || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && [][_Symbol$iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    for (var o, l = [], n = t.call(r); !(o = n.next()).done;) l.push(e && -1 !== e.indexOf(l.length) ? void 0 : o.value);
    return l;
  }
}
export { _iterableToArray as default };