import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, t) {
  var e = "undefined" != typeof _Symbol,
    l = null == r ? null : e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == l ? !e || Object(_Symbol$iterator) === _Symbol$iterator || !_getIteratorMethod("") : l === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"]))) return r;
  if (null != l) {
    var a,
      i,
      n,
      o,
      u = [],
      y = !0,
      f = !1;
    try {
      if (n = (l = l.call(r)).next, 0 === t) {
        if (Object(l) !== l) return;
        y = !1;
      } else for (; !(y = (a = n.call(l)).done) && (_pushInstanceProperty(u).call(u, a.value), u.length !== t); y = !0);
    } catch (r) {
      f = !0, i = r;
    } finally {
      try {
        if (!y && null != l["return"] && (o = l["return"](), Object(o) !== o)) return;
      } finally {
        if (f) throw i;
      }
    }
    return u;
  }
}
export { _iterableToArrayLimit as default };