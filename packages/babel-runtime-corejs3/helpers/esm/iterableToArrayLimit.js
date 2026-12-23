import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArrayLimit(r, l, e) {
  if (null != r) {
    var t,
      i,
      n,
      a = "undefined" != typeof _Symbol,
      f = "@@iterator",
      u = a && _Symbol$iterator,
      o = a && _getIteratorMethod(r) || r[f];
    if (_Array$isArray(r) && (null == o ? !a || Object(u) === u || !""[u] : o === (a && (_valuesInstanceProperty([]) || [][u]) || [][f]))) return r;
    if (null != o) {
      var y = [],
        c = !0,
        b = !1;
      try {
        if (i = (o = o.call(r)).next, 0 === l) {
          if (Object(o) !== o) return;
          c = !1;
        } else for (; !(c = (u = i.call(o)).done) && (_pushInstanceProperty(y).call(y, e && -1 !== _indexOfInstanceProperty(e).call(e, y.length) ? void 0 : u.value), y.length !== l); c = !0);
      } catch (r) {
        b = !0, t = r;
      } finally {
        try {
          if (!c && null != (n = o["return"]) && (n = n.call(o), Object(n) !== n)) return;
        } finally {
          if (b) throw t;
        }
      }
      return y;
    }
  }
}
export { _iterableToArrayLimit as default };