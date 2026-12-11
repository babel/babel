import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, t) {
  var l = "undefined" != typeof _Symbol,
    e = null == r ? null : l && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == e ? !l || Object(_Symbol$iterator) === _Symbol$iterator || !_getIteratorMethod("") : e === (l && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"]))) return r;
  if (null != e) {
    var a,
      i,
      o,
      n,
      u = [],
      y = !0,
      f = !1;
    try {
      if (o = (e = e.call(r)).next, 0 === t) {
        if (Object(e) !== e) return;
        y = !1;
      } else for (; !(y = (a = o.call(e)).done) && (_pushInstanceProperty(u).call(u, a.value), u.length !== t); y = !0);
    } catch (r) {
      f = !0, i = r;
    } finally {
      try {
        if (!y && null != (n = e["return"]) && (n = n.call(e), Object(n) !== n)) return;
      } finally {
        if (f) throw i;
      }
    }
    return u;
  }
}
export { _iterableToArrayLimit as default };