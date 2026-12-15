/* @minVersion 7.0.0-beta.0 */

export default function _classCallCheck<T extends object>(
  instance: unknown,
  Constructor: new (...args: any[]) => T,
): asserts instance is T {
  if (
    !Object.prototype.isPrototypeOf.call(
      Constructor.prototype,
      instance as object,
    )
  ) {
    throw new TypeError("Cannot call a class as a function");
  }
}
