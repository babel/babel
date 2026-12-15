/* @minVersion 7.0.0-beta.0 */

export default function _iterableToArray<T>(
  iter: Iterable<T>,
  holes?: number[],
) {
  // no == null check: reading the property of null/undefined must throw,
  // like it does when spreading them
  var iterator =
    (typeof Symbol !== "undefined" && iter[Symbol.iterator]) ||
    (iter as any)["@@iterator"];
  // fast path, but not for arrays (or proxies) with a custom iterator
  if (
    Array.isArray(iter) &&
    (iterator == null ||
      iterator === (typeof Symbol !== "undefined" && [][Symbol.iterator]) ||
      iterator === ([] as any)["@@iterator"])
  ) {
    return iter as T[];
  }
  if (iterator == null) return;
  // don't use Array.from, it would read the iterator a second time
  var arr: T[] = [];
  var it = iterator.call(iter);
  if (!holes) {
    for (var step; !(step = it.next()).done;) {
      arr.push(step.value);
    }
    return arr;
  }
  // Cache `next` once and skip reading values at elided positions, like
  // native destructuring. Iterator-operation failures propagate without
  // closing the iterator, matching native destructuring and `Array.from`.
  var next = it.next;
  var result: IteratorResult<T>;
  while (true) {
    result = next.call(it);
    if (Object(result) !== result) {
      throw new TypeError("Iterator result is not an object");
    }
    if (result.done) break;
    arr.push(
      holes.indexOf(arr.length) > -1 ? (void 0 as unknown as T) : result.value,
    );
  }
  return arr;
}
