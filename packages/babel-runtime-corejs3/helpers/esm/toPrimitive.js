import _typeof from "./typeof.js";
import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$toPrimitive from "core-js-pure/features/symbol/to-primitive.js";
function toPrimitive(t, r) {
  function e(t) {
    return "object" != _typeof(t) && "function" != typeof t || !t;
  }
  if (e(t)) return t;
  var i,
    o,
    n = e.call;
  if ("undefined" != typeof _Symbol && null != (i = t[_Symbol$toPrimitive])) {
    if (e(o = n.call(i, t, r || "default"))) return o;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  for (var f = 2; f--;) if ("function" == typeof (i = "string" === r == !f ? t.valueOf : t.toString) && e(o = n.call(i, t))) return o;
  throw new TypeError("Cannot convert object to primitive value");
}
export { toPrimitive as default };