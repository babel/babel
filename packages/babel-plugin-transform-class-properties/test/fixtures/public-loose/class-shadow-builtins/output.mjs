function _defineProperty(r, t, o) { return (t = _toPropertyKey(t)) in r ? Object.defineProperty(r, t, { value: o, enumerable: !0, configurable: !0, writable: !0 }) : r[t] = o, r; }
function _toPropertyKey(r) { var o = _toPrimitive(r, "string"); return "symbol" == typeof o ? o : o + ""; }
function _toPrimitive(i, t) { function isPrimitive(i) { return "object" != typeof i && "function" != typeof i || !i; } if (isPrimitive(i)) return i; var r, e, o = function () {}.call; if ("undefined" != typeof Symbol && null != (r = i[Symbol.toPrimitive])) { if (isPrimitive(e = o.call(r, i, t || "default"))) return e; throw new TypeError("@@toPrimitive must return a primitive value."); } for (var n = "string" === t ? ["toString", "valueOf"] : ["valueOf", "toString"], f = 0; f < 2; f++) if ("function" == typeof (r = i[n[f]]) && isPrimitive(e = o.call(r, i))) return e; throw new TypeError("Cannot convert object to primitive value"); }
class _TypeError2 {
  constructor() {
    _defineProperty(this, "message", void 0);
  }
}
export { _TypeError2 as TypeError };
