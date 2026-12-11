import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArray(r) {
  var e = "undefined" != typeof _Symbol,
    t = e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && t === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"])) return r;
  if (null != t) {
    for (var a, o = [], l = t.call(r); !(a = l.next()).done;) _pushInstanceProperty(o).call(o, a.value);
    return o;
  }
}
export { _iterableToArray as default };