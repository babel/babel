/* @minVersion 7.1.5 */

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
  var call = Function.prototype.call;
  var method, res;
  if (typeof Symbol !== "undefined") {
    // @ts-expect-error Symbol.toPrimitive might not index {}
    method = input[Symbol.toPrimitive];
    if (method != null) {
      res = call.call(method, input, hint || "default");
      if (isPrimitive(res)) return res;
      throw new TypeError("@@toPrimitive must return a primitive value.");
    }
  }
  var names =
    hint === "string" ? ["toString", "valueOf"] : ["valueOf", "toString"];
  for (var i = 0; i < 2; i++) {
    method = (input as any)[names[i]];
    if (typeof method === "function") {
      res = call.call(method, input);
      if (isPrimitive(res)) return res;
    }
  }
  throw new TypeError("Cannot convert object to primitive value");
}
