import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$iterator from "core-js-pure/features/symbol/iterator.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import _valuesInstanceProperty from "core-js-pure/features/instance/values.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _indexOfInstanceProperty from "core-js-pure/features/instance/index-of.js";
function _iterableToArray(r, e) {
  var t = "undefined" != typeof _Symbol,
    l = "@@iterator",
    a = t && _Symbol$iterator,
    o = t && _getIteratorMethod(r) || r[l];
  if (_Array$isArray(r) && (null == o ? !t || Object(a) === a || !""[a] : o === (t && (_valuesInstanceProperty([]) || [][a]) || [][l]))) return r;
  if (null != o) {
    for (var n = [], i = o.call(r); !(a = i.next()).done;) _pushInstanceProperty(n).call(n, e && -1 !== _indexOfInstanceProperty(e).call(e, n.length) ? void 0 : a.value);
    return n;
  }
}
export { _iterableToArray as default };