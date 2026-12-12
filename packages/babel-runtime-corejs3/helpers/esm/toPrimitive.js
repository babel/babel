import _typeof from "./typeof.js";
import _Symbol from "core-js-pure/features/symbol/index.js";
import _Symbol$toPrimitive from "core-js-pure/features/symbol/to-primitive.js";
function toPrimitive(t, e) {
  if ("object" != _typeof(t) && "function" != typeof t || !t) return t;
  for (var i, o, r = toPrimitive.call, n = "undefined" != typeof _Symbol && null != (i = t[_Symbol$toPrimitive]), f = n ? 1 : 2; f--;) if ((n || "function" == typeof (i = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof(o = n ? r.call(i, t, e || "default") : r.call(i, t)) && "function" != typeof o || !o)) return o;
  throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value");
}
export { toPrimitive as default };