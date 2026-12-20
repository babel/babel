import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArrayLimit(r, l, e) {
  var t = null == r ? null : "undefined" != typeof _Symbol && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && _getIteratorMethod([])) || t === []["@@iterator"])) return r;
  if (null != t) {
    var n,
      i,
      a,
      o,
      f = [],
      u = !0,
      y = !1;
    try {
      if (a = (t = t.call(r)).next, 0 === l) {
        if (Object(t) !== t) return;
        u = !1;
      } else for (; !(u = (n = a.call(t)).done) && (_pushInstanceProperty(f).call(f, e && -1 !== _indexOfInstanceProperty(e).call(e, f.length) ? void 0 : n.value), f.length !== l); u = !0);
    } catch (r) {
      y = !0, i = r;
    } finally {
      try {
        if (!u && null != (o = t["return"]) && (o = o.call(t), Object(o) !== o)) return;
      } finally {
        if (y) throw i;
      }
    }
    return f;
  }
}
export { _iterableToArrayLimit as default };