import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, l) {
  var t = "undefined" != typeof _Symbol,
    e = null == r ? null : t && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && e === (t && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"])) return r;
  if (null != e) {
    var a,
      i,
      n,
      u,
      o = [],
      f = !0,
      y = !1;
    try {
      if (n = (e = e.call(r)).next, 0 === l) {
        if (Object(e) !== e) return;
        f = !1;
      } else for (; !(f = (a = n.call(e)).done) && (_pushInstanceProperty(o).call(o, a.value), o.length !== l); f = !0);
    } catch (r) {
      y = !0, i = r;
    } finally {
      try {
        if (!f && null != (u = e["return"]) && (u = u.call(e), Object(u) !== u)) return;
      } finally {
        if (y) throw i;
      }
    }
    return o;
  }
}
export { _iterableToArrayLimit as default };