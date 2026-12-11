"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, t) { var e = "undefined" != typeof Symbol, l = null == r ? null : e && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && l === (e && ([].values || [][Symbol.iterator]) || []["@@iterator"])) return r; if (null != l) { var n, a, i, u, o = [], f = !0, y = !1; try { if (i = (l = l.call(r)).next, 0 === t) { if (Object(l) !== l) return; f = !1; } else for (; !(f = (n = i.call(l)).done) && (o.push(n.value), o.length !== t); f = !0); } catch (r) { y = !0, a = r; } finally { try { if (!f && null != l["return"] && (u = l["return"](), Object(u) !== u)) return; } finally { if (y) throw a; } } return o; } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
