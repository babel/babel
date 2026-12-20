import iterableToArrayLimit from "./iterableToArrayLimit.js";
import unsupportedIterableToArray from "./unsupportedIterableToArray.js";
import nonIterableRest from "./nonIterableRest.js";
function _slicedToArray(r, e, t) {
  return iterableToArrayLimit(r, e, t) || unsupportedIterableToArray(r, e) || nonIterableRest();
}
export { _slicedToArray as default };