import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, t) {
  if (null != r) {
    var e,
      l,
      n,
      i = "undefined" != typeof _Symbol,
      a = "@@iterator",
      u = i && _Symbol$iterator,
      f = i && _getIteratorMethod(r) || r[a];
    if (_Array$isArray(r) && (null == f ? !i || Object(u) === u || !""[u] : f === (i && (_valuesInstanceProperty([]) || [][u]) || [][a]))) return r;
    if (null != f) {
      var o = [],
        y = !0,
        c = !1;
      try {
        if (l = (f = f.call(r)).next, 0 === t) {
          if (Object(f) !== f) return;
          y = !1;
        } else for (; !(y = (u = l.call(f)).done) && (_pushInstanceProperty(o).call(o, u.value), o.length !== t); y = !0);
      } catch (r) {
        c = !0, e = r;
      } finally {
        try {
          if (!y && null != f["return"] && (n = f["return"](), Object(n) !== n)) return;
        } finally {
          if (c) throw e;
        }
      }
      return o;
    }
  }
}
export { _iterableToArrayLimit as default };