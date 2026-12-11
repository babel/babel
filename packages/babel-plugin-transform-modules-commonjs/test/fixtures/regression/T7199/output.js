"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i, a) { return _iterableToArrayLimit(e, i, a) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, l, t) { var e = "undefined" != typeof Symbol, i = null == r ? null : e && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && i === (e && ([].values || [][Symbol.iterator]) || []["@@iterator"])) return r; if (null != i) { var n, a, o, u, f = [], y = !0, c = !1; try { if (o = (i = i.call(r)).next, 0 === l) { if (Object(i) !== i) return; y = !1; } else for (; !(y = (n = o.call(i)).done) && (f.push(t && -1 !== t.indexOf(f.length) ? void 0 : n.value), f.length !== l); y = !0); } catch (r) { c = !0, a = r; } finally { try { if (!y && null != (u = i["return"]) && (u = u.call(i), Object(u) !== u)) return; } finally { if (c) throw a; } } return f; } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
