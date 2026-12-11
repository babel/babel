import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol,
    a = t && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && a === (t && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"])) return r;
  if (null != a) {
    for (var o, i = [], l = a.call(r); !(o = l.next()).done;) _pushInstanceProperty(i).call(i, e && -1 !== _indexOfInstanceProperty(e).call(e, i.length) ? void 0 : o.value);
    return i;
  }
}
export { _iterableToArray as default };