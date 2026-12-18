import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, l) {
  if (null != r) {
    var t,
      e,
      a,
      i = "undefined" != typeof _Symbol,
      n = "@@iterator",
      u = i && _Symbol$iterator,
      f = i && _getIteratorMethod(r) || r[n];
    if (_Array$isArray(r) && (null == f ? !i || Object(u) === u || !""[u] : f === (i && (_valuesInstanceProperty([]) || [][u]) || [][n]))) return r;
    if (null != f) {
      var o = [],
        y = !0,
        c = !1;
      try {
        if (e = (f = f.call(r)).next, 0 === l) {
          if (Object(f) !== f) return;
          y = !1;
        } else for (; !(y = (u = e.call(f)).done) && (_pushInstanceProperty(o).call(o, u.value), o.length !== l); y = !0);
      } catch (r) {
        c = !0, t = r;
      } finally {
        try {
          if (!y && null != (a = f["return"]) && (a = a.call(f), Object(a) !== a)) return;
        } finally {
          if (c) throw t;
        }
      }
      return o;
    }
  }
}
export { _iterableToArrayLimit as default };