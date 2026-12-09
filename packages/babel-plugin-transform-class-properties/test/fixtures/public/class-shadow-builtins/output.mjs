function _defineProperty(r, t, o) { return (t = _toPropertyKey(t)) in r ? Object.defineProperty(r, t, { value: o, enumerable: !0, configurable: !0, writable: !0 }) : r[t] = o, r; }
function _toPropertyKey(r) { var o = _toPrimitive(r, "string"); return "symbol" == typeof o ? o : o + ""; }
function _toPrimitive(t, r) { function e(t) { return "object" != typeof t && "function" != typeof t || !t; } if (e(t)) return t; var i, o, n = e.call; if ("undefined" != typeof Symbol && null != (i = t[Symbol.toPrimitive])) { if (e(o = n.call(i, t, r || "default"))) return o; throw new TypeError("@@toPrimitive must return a primitive value."); } for (var f = 2; f--;) if ("function" == typeof (i = "string" === r == !f ? t.valueOf : t.toString) && e(o = n.call(i, t))) return o; throw new TypeError("Cannot convert object to primitive value"); }
class _TypeError2 {
  constructor() {
    _defineProperty(this, "message", void 0);
  }
}
export { _TypeError2 as TypeError };
