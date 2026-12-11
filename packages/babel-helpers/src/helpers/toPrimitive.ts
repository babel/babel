/* @minVersion 7.1.5 */

// https://tc39.es/ecma262/#sec-toprimitive
export default function toPrimitive(
  input: unknown,
  hint?: "default" | "string" | "number",
) {
  // `typeof` is used so that polyfilled symbols are primitives
  if ((typeof input !== "object" && typeof input !== "function") || !input) {
    return input;
  }
  var call = toPrimitive.call;
  var method, res;
  var exotic =
    typeof Symbol !== "undefined" &&
    (method = (input as any)[Symbol.toPrimitive]) != null;
  for (var remaining = exotic ? 1 : 2; remaining--; ) {
    if (
      exotic ||
      typeof (method =
        (hint === "string") === !remaining
          ? (input as any).valueOf
          : (input as any).toString) === "function"
    ) {
      res = exotic
        ? call.call(method, input, hint || "default")
        : call.call(method, input);
      if ((typeof res !== "object" && typeof res !== "function") || !res) {
        return res;
      }
    }
  }
  throw new TypeError(
    exotic
      ? "@@toPrimitive must return a primitive value."
      : "Cannot convert object to primitive value",
  );
}
