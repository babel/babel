/* @minVersion 7.0.0-beta.0 */

import iterableToArrayLimit from "./iterableToArrayLimit.ts";
import unsupportedIterableToArray from "./unsupportedIterableToArray.ts";
// @ts-expect-error nonIterableRest is still being converted to TS.
import nonIterableRest from "./nonIterableRest.ts";

export default function _slicedToArray<T>(
  arr: any,
  i: number,
  holes?: number[],
): T[] {
  return (
    iterableToArrayLimit<T>(arr, i, holes) ||
    unsupportedIterableToArray<T>(arr, i) ||
    nonIterableRest()
  );
}
