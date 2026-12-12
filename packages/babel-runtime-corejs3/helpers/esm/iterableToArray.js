import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
function _iterableToArray(r) {
  var e = "undefined" != typeof _Symbol,
    t = "@@iterator",
    a = e && _Symbol$iterator,
    l = e && _getIteratorMethod(r) || r[t];
  if (_Array$isArray(r) && (null == l ? !e || Object(a) === a || !""[a] : l === (e && (_valuesInstanceProperty([]) || [][a]) || [][t]))) return r;
  if (null != l) {
    for (var o = [], n = l.call(r); !(a = n.next()).done;) _pushInstanceProperty(o).call(o, a.value);
    return o;
  }
}
export { _iterableToArray as default };