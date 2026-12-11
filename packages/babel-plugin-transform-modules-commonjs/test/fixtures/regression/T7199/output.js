"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, t) { var l = "undefined" != typeof Symbol, e = null == r ? null : l && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e ? !l || Object(Symbol.iterator) === Symbol.iterator || !""[Symbol.iterator] : e === (l && ([].values || [][Symbol.iterator]) || []["@@iterator"]))) return r; if (null != e) { var a, i, o, n, u = [], y = !0, f = !1; try { if (o = (e = e.call(r)).next, 0 === t) { if (Object(e) !== e) return; y = !1; } else for (; !(y = (a = o.call(e)).done) && (u.push(a.value), u.length !== t); y = !0); } catch (r) { f = !0, i = r; } finally { try { if (!y && null != (n = e["return"]) && (n = n.call(e), Object(n) !== n)) return; } finally { if (f) throw i; } } return u; } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
