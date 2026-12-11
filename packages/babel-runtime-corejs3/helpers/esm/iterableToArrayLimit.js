import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArrayLimit(r, l, t) {
  var e = "undefined" != typeof _Symbol,
    i = null == r ? null : e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && i === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"])) return r;
  if (null != i) {
    var n,
      a,
      o,
      u,
      f = [],
      y = !0,
      c = !1;
    try {
      if (o = (i = i.call(r)).next, 0 === l) {
        if (Object(i) !== i) return;
        y = !1;
      } else for (; !(y = (n = o.call(i)).done) && (_pushInstanceProperty(f).call(f, t && -1 !== _indexOfInstanceProperty(t).call(t, f.length) ? void 0 : n.value), f.length !== l); y = !0);
    } catch (r) {
      c = !0, a = r;
    } finally {
      try {
        if (!y && null != (u = i["return"]) && (u = u.call(i), Object(u) !== u)) return;
      } finally {
        if (c) throw a;
      }
    }
    return f;
  }
}
export { _iterableToArrayLimit as default };