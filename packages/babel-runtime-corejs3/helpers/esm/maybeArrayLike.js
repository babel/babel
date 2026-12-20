import _Array$isArray from "core-js-pure/features/array/is-array.js";
import arrayLikeToArray from "./arrayLikeToArray.js";
function _maybeArrayLike(r, a, e, y) {
  if (a && !_Array$isArray(a) && "number" == typeof a.length) {
    var i = a.length;
    return arrayLikeToArray(a, void 0 !== e && e < i ? e : i);
  }
  return r(a, e, y);
}
export { _maybeArrayLike as default };