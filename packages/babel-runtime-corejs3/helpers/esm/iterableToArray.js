import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && _getIteratorMethod([])) || t === []["@@iterator"])) return r;
  if (null != t) {
    for (var o, l = [], n = t.call(r); !(o = n.next()).done;) _pushInstanceProperty(l).call(l, e && -1 !== _indexOfInstanceProperty(e).call(e, l.length) ? void 0 : o.value);
    return l;
  }
}
export { _iterableToArray as default };