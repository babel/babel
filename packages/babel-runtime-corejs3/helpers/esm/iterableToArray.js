import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArray(r) {
  var t = "undefined" != typeof _Symbol,
    e = t && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == e ? !t || Object(_Symbol$iterator) === _Symbol$iterator || !_getIteratorMethod("") : e === (t && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"]))) return r;
  if (null != e) {
    for (var o, a = [], l = e.call(r); !(o = l.next()).done;) _pushInstanceProperty(a).call(a, o.value);
    return a;
  }
}
export { _iterableToArray as default };