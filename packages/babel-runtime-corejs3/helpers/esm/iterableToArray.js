import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == t || t === ("undefined" != typeof _Symbol && _getIteratorMethod([])) || t === []["@@iterator"])) return r;
  if (null != t) {
    var o = [],
      a = t.call(r);
    if (!e) {
      for (var n; !(n = a.next()).done;) _pushInstanceProperty(o).call(o, n.value);
      return o;
    }
    for (var l, i = a.next;;) {
      if (l = i.call(a), Object(l) !== l) throw new TypeError("Iterator result is not an object");
      if (l.done) break;
      _pushInstanceProperty(o).call(o, _indexOfInstanceProperty(e).call(e, o.length) > -1 ? void 0 : l.value);
    }
    return o;
  }
}
export { _iterableToArray as default };