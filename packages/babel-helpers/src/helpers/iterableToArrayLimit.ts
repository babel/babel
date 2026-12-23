/* @minVersion 7.0.0-beta.0 */

export default function _iterableToArrayLimit<T>(
  arr: Iterable<T>,
  i: number,
  holes?: number[],
) {
  // this is an expanded form of \`for...of\` that properly supports abrupt completions of
  // iterators etc.

  if (arr == null) return;
  var hasSymbol = typeof Symbol !== "undefined";
  var key = "@@iterator";
  var step: any = hasSymbol && Symbol.iterator;
  var iteratorError, next, _return;
  var iterator: Iterator<T> =
    (hasSymbol && arr[Symbol.iterator]) || (arr as any)[key];
  // fast path, but not for arrays (or proxies) with a custom iterator
  if (
    Array.isArray(arr) &&
    (iterator == null
      ? !hasSymbol || Object(step) === step || !""[step]
      : (iterator as unknown) ===
        ((hasSymbol && (([] as any).values || [][step])) || ([] as any)[key]))
  ) {
    return arr as unknown as T[];
  }
  if (iterator == null) return;

  var _arr: T[] = [];
  var iteratorNormalCompletion = true;
  var didIteratorError = false;
  try {
    next = (iterator = (iterator as unknown as Function).call(arr)).next;
    if (i === 0) {
      if (Object(iterator) !== iterator) return;
      iteratorNormalCompletion = false;
    } else {
      for (
        ;
        !(iteratorNormalCompletion = (step = next.call(iterator)).done);
        iteratorNormalCompletion = true
      ) {
        _arr.push(
          holes && holes.indexOf(_arr.length) !== -1 ? void 0 : step.value,
        );
        if (_arr.length === i) break;
      }
    }
  } catch (err) {
    didIteratorError = true;
    iteratorError = err;
  } finally {
    try {
      if (!iteratorNormalCompletion && (_return = iterator["return"]) != null) {
        _return = _return.call(iterator);
        // eslint-disable-next-line no-unsafe-finally
        if (Object(_return) !== _return) return;
      }
    } finally {
      // eslint-disable-next-line no-unsafe-finally
      if (didIteratorError) throw iteratorError;
    }
  }
  return _arr;
}
