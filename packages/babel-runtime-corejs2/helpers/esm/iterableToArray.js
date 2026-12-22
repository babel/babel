import _Symbol from "core-js/library/fn/symbol/index.js";
import _Symbol$iterator from "core-js/library/fn/symbol/iterator.js";
import _Array$isArray from "core-js/library/fn/array/is-array.js";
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
export { _iterableToArray as default };