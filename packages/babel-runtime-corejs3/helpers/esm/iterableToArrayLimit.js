import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArrayLimit(r, t, l) {
  var e = "undefined" != typeof _Symbol,
    i = null == r ? null : e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == i ? !e || Object(_Symbol$iterator) === _Symbol$iterator || !_getIteratorMethod("") : i === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"]))) return r;
  if (null != i) {
    var a,
      n,
      o,
      u,
      f = [],
      y = !0,
      b = !1;
    try {
      if (o = (i = i.call(r)).next, 0 === t) {
        if (Object(i) !== i) return;
        y = !1;
      } else for (; !(y = (a = o.call(i)).done) && (_pushInstanceProperty(f).call(f, l && -1 !== _indexOfInstanceProperty(l).call(l, f.length) ? void 0 : a.value), f.length !== t); y = !0);
    } catch (r) {
      b = !0, n = r;
    } finally {
      try {
        if (!y && null != (u = i["return"]) && (u = u.call(i), Object(u) !== u)) return;
      } finally {
        if (b) throw n;
      }
    }
    return f;
  }
}
export { _iterableToArrayLimit as default };