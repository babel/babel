import _Array$isArray from "core-js-pure/features/array/is-array.js";
import arrayLikeToArray from "./arrayLikeToArray.js";
function _maybeArrayLike(e, a, t, i) {
  if (a && !_Array$isArray(a) && "number" == typeof a.length) {
    var n = a.length;
    return arrayLikeToArray(a, void 0 !== t && t < n ? t : n);
  }
  return e(a, t, i);
}
export { _maybeArrayLike as default };