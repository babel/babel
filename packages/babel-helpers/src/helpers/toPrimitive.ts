/* @minVersion 7.1.5 */
/* @mangleFns */

// https://tc39.es/ecma262/#sec-toprimitive
export default function toPrimitive(
  input: unknown,
  hint?: "default" | "string" | "number",
) {
  // `typeof` is used so that polyfilled symbols are primitives
  function isPrimitive(value: unknown) {
    return (typeof value !== "object" && typeof value !== "function") || !value;
  }
  if (isPrimitive(input)) return input;
  var call = isPrimitive.call;
  var method, res;
  if (
    typeof Symbol !== "undefined" &&
    (method = (input as any)[Symbol.toPrimitive]) != null
  ) {
    res = call.call(method, input, hint || "default");
    if (isPrimitive(res)) return res;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  for (var remaining = 2; remaining--;) {
    method =
      (hint === "string") === !remaining
        ? (input as any).valueOf
        : (input as any).toString;
    if (typeof method === "function") {
      res = call.call(method, input);
      if (isPrimitive(res)) return res;
    }
  }
  throw new TypeError("Cannot convert object to primitive value");
}
