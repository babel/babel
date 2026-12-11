import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, t) {
  var e = "undefined" != typeof _Symbol,
    l = null == r ? null : e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && l === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"])) return r;
  if (null != l) {
    var n,
      a,
      i,
      u,
      o = [],
      f = !0,
      y = !1;
    try {
      if (i = (l = l.call(r)).next, 0 === t) {
        if (Object(l) !== l) return;
        f = !1;
      } else for (; !(f = (n = i.call(l)).done) && (_pushInstanceProperty(o).call(o, n.value), o.length !== t); f = !0);
    } catch (r) {
      y = !0, a = r;
    } finally {
      try {
        if (!f && null != l["return"] && (u = l["return"](), Object(u) !== u)) return;
      } finally {
        if (y) throw a;
      }
    }
    return o;
  }
}
export { _iterableToArrayLimit as default };