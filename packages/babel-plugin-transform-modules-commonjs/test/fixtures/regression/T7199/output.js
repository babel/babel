"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, t) { if (null != r) { var e, l, n, i = "undefined" != typeof Symbol, a = "@@iterator", u = i && Symbol.iterator, f = i && r[Symbol.iterator] || r[a]; if (Array.isArray(r) && (null == f ? !i || Object(u) === u || !""[u] : f === (i && ([].values || [][u]) || [][a]))) return r; if (null != f) { var o = [], y = !0, c = !1; try { if (l = (f = f.call(r)).next, 0 === t) { if (Object(f) !== f) return; y = !1; } else for (; !(y = (u = l.call(f)).done) && (o.push(u.value), o.length !== t); y = !0); } catch (r) { c = !0, e = r; } finally { try { if (!y && null != f["return"] && (n = f["return"](), Object(n) !== n)) return; } finally { if (c) throw e; } } return o; } } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
