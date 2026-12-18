"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, l) { if (null != r) { var t, e, a, i = "undefined" != typeof Symbol, n = "@@iterator", u = i && Symbol.iterator, f = i && r[Symbol.iterator] || r[n]; if (Array.isArray(r) && (null == f ? !i || Object(u) === u || !""[u] : f === (i && ([].values || [][u]) || [][n]))) return r; if (null != f) { var o = [], y = !0, c = !1; try { if (e = (f = f.call(r)).next, 0 === l) { if (Object(f) !== f) return; y = !1; } else for (; !(y = (u = e.call(f)).done) && (o.push(u.value), o.length !== l); y = !0); } catch (r) { c = !0, t = r; } finally { try { if (!y && null != (a = f["return"]) && (a = a.call(f), Object(a) !== a)) return; } finally { if (c) throw t; } } return o; } } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
