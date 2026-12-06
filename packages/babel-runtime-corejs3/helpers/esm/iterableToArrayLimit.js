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
      f = [],
      o = !0,
      u = !1;
    try {
      if (i = (t = t.call(r)).next, 0 === l) {
        if (Object(t) !== t) return;
        o = !1;
      } else for (; !(o = (e = i.call(t)).done) && (_pushInstanceProperty(f).call(f, e.value), f.length !== l); o = !0);
    } catch (r) {
      u = !0, n = r;
    } finally {
      try {
        if (!o) {
          var y = t["return"];
          if (null != y && (a = function () {}.call.call(y, t), Object(a) !== a)) return;
        }
      } finally {
        if (u) throw n;
      }
    }
    return f;
  }
}
export { _iterableToArrayLimit as default };