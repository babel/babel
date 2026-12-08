import _typeof from "./typeof.js";
import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$toPrimitive from "core-js-pure/features/symbol/to-primitive.js";
function toPrimitive(i, t) {
  function isPrimitive(i) {
    return "object" != _typeof(i) && "function" != typeof i || !i;
  }
  if (isPrimitive(i)) return i;
  var r,
    e,
    o = function () {}.call;
  if ("undefined" != typeof _Symbol && null != (r = i[_Symbol$toPrimitive])) {
    if (isPrimitive(e = o.call(r, i, t || "default"))) return e;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  for (var n = "string" === t ? ["toString", "valueOf"] : ["valueOf", "toString"], f = 0; f < 2; f++) if ("function" == typeof (r = i[n[f]]) && isPrimitive(e = o.call(r, i))) return e;
  throw new TypeError("Cannot convert object to primitive value");
}
export { toPrimitive as default };