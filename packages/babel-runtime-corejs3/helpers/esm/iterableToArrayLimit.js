import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArrayLimit(r, l) {
  var t = null == r ? null : "undefined" != typeof _Symbol && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && _getIteratorMethod([])) || t === []["@@iterator"])) return r;
  if (null != t) {
    var e,
      n,
      i,
      a,
      o = [],
      u = !0,
      f = !1;
    try {
      if (i = (t = t.call(r)).next, 0 === l) {
        if (Object(t) !== t) return;
        u = !1;
      } else for (; !(u = (e = i.call(t)).done) && (_pushInstanceProperty(o).call(o, e.value), o.length !== l); u = !0);
    } catch (r) {
      f = !0, n = r;
    } finally {
      try {
        if (!u && null != (a = t["return"]) && (a = function () {}.call.call(a, t), Object(a) !== a)) return;
      } finally {
        if (f) throw n;
      }
    }
    return o;
  }
}
export { _iterableToArrayLimit as default };