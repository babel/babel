/* @minVersion 7.0.0-beta.0 */

export default function _iterableToArray<T>(
  iter: Iterable<T>,
  holes?: number[],
) {
  // no == null check: reading the property of null/undefined must throw,
  // like it does when spreading them
  var hasSymbol = typeof Symbol !== "undefined";
  var key = "@@iterator";
  var step: any = hasSymbol && Symbol.iterator;
  var iterator = (hasSymbol && iter[Symbol.iterator]) || (iter as any)[key];
  // fast path, but not for arrays (or proxies) with a custom iterator
  if (
    Array.isArray(iter) &&
    (iterator == null
      ? !hasSymbol || Object(step) === step || !""[step]
      : iterator ===
        ((hasSymbol && (([] as any).values || [][step])) || ([] as any)[key]))
  ) {
    return iter as T[];
  }
  if (iterator == null) return;
  // don't use Array.from, it would read the iterator a second time
  var arr: T[] = [];
  for (var it = iterator.call(iter); !(step = it.next()).done; ) {
    arr.push(holes && holes.indexOf(arr.length) !== -1 ? void 0 : step.value);
  }
  return arr;
}
