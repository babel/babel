"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i, a) { return _iterableToArrayLimit(e, i, a) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, t, l) { var e = "undefined" != typeof Symbol, i = null == r ? null : e && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == i ? !e || Object(Symbol.iterator) === Symbol.iterator || !""[Symbol.iterator] : i === (e && ([].values || [][Symbol.iterator]) || []["@@iterator"]))) return r; if (null != i) { var a, n, o, u, f = [], y = !0, b = !1; try { if (o = (i = i.call(r)).next, 0 === t) { if (Object(i) !== i) return; y = !1; } else for (; !(y = (a = o.call(i)).done) && (f.push(l && -1 !== l.indexOf(f.length) ? void 0 : a.value), f.length !== t); y = !0); } catch (r) { b = !0, n = r; } finally { try { if (!y && null != (u = i["return"]) && (u = u.call(i), Object(u) !== u)) return; } finally { if (b) throw n; } } return f; } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
