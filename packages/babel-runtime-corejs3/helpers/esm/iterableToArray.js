import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArray(r, t) {
  var e = "undefined" != typeof _Symbol,
    o = e && _getIteratorMethod(r) || r["@@iterator"];
  if (_Array$isArray(r) && (null == o ? !e || Object(_Symbol$iterator) === _Symbol$iterator || !_getIteratorMethod("") : o === (e && (_valuesInstanceProperty([]) || _getIteratorMethod([])) || []["@@iterator"]))) return r;
  if (null != o) {
    for (var a, l = [], i = o.call(r); !(a = i.next()).done;) _pushInstanceProperty(l).call(l, t && -1 !== _indexOfInstanceProperty(t).call(t, l.length) ? void 0 : a.value);
    return l;
  }
}
export { _iterableToArray as default };