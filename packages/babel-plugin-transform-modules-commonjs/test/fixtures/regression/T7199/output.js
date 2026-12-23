"use strict";

var _foo = _interopRequireDefault(require("foo"));
function _interopRequireDefault(e) { return e && e.__esModule ? e : { "default": e }; }
function _slicedToArray(e, i, a) { return _iterableToArrayLimit(e, i, a) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, l, e) { if (null != r) { var t, i, n, a = "undefined" != typeof Symbol, f = "@@iterator", u = a && Symbol.iterator, o = a && r[Symbol.iterator] || r[f]; if (Array.isArray(r) && (null == o ? !a || Object(u) === u || !""[u] : o === (a && ([].values || [][u]) || [][f]))) return r; if (null != o) { var y = [], c = !0, b = !1; try { if (i = (o = o.call(r)).next, 0 === l) { if (Object(o) !== o) return; c = !1; } else for (; !(c = (u = i.call(o)).done) && (y.push(e && -1 !== e.indexOf(y.length) ? void 0 : u.value), y.length !== l); c = !0); } catch (r) { b = !0, t = r; } finally { try { if (!c && null != (n = o["return"]) && (n = n.call(o), Object(n) !== n)) return; } finally { if (b) throw t; } } return y; } } }
const _bar = bar,
  _bar2 = _slicedToArray(_bar, 1),
  x = _bar2[0];
