/* @minVersion 7.0.0-beta.0 */

export default function _iterableToArray<T>(
  iter: Iterable<T>,
  holes?: number[],
) {
  // no == null check: reading the property of null/undefined must throw,
  // like it does when spreading them
  var hasSymbol = typeof Symbol !== "undefined";
  var iterator =
    (hasSymbol && iter[Symbol.iterator]) || (iter as any)["@@iterator"];
  // fast path, but not for arrays (or proxies) with a custom iterator
  if (
    Array.isArray(iter) &&
    (iterator == null
      ? !hasSymbol ||
        Object(Symbol.iterator) === Symbol.iterator ||
        !""[Symbol.iterator]
      : iterator ===
        ((hasSymbol && (([] as any).values || [][Symbol.iterator])) ||
          ([] as any)["@@iterator"]))
  ) {
    return iter as T[];
  }
  if (iterator == null) return;
  // don't use Array.from, it would read the iterator a second time
  var arr: T[] = [];
  for (var it = iterator.call(iter), step; !(step = it.next()).done;) {
    arr.push(holes && holes.indexOf(arr.length) !== -1 ? void 0 : step.value);
  }
  return arr;
}
