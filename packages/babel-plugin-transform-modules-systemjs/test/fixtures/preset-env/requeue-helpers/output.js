System.register([], function (_export, _context) {
  "use strict";

  var symbol;
  function _classCallCheck(a, n) { if (!(a instanceof n)) throw new TypeError("Cannot call a class as a function"); }
  function _defineProperties(r, t) { for (var o = 0; o < t.length; o++) { var i = t[o]; i.enumerable = i.enumerable || !1, i.configurable = !0, "value" in i && (i.writable = !0), Object.defineProperty(r, _toPropertyKey(i.key), i); } }
  function _createClass(e, r, t) { return r && _defineProperties(e.prototype, r), t && _defineProperties(e, t), Object.defineProperty(e, "prototype", { writable: !1 }), e; }
  function _defineProperty(r, t, o) { return (t = _toPropertyKey(t)) in r ? Object.defineProperty(r, t, { value: o, enumerable: !0, configurable: !0, writable: !0 }) : r[t] = o, r; }
  function _toPropertyKey(r) { var o = _toPrimitive(r, "string"); return "symbol" == _typeof(o) ? o : o + ""; }
  function _toPrimitive(i, t) { function isPrimitive(i) { return "object" != _typeof(i) && "function" != typeof i || !i; } if (isPrimitive(i)) return i; var r, e, o = function () {}.call; if ("undefined" != typeof Symbol && null != (r = i[Symbol.toPrimitive])) { if (isPrimitive(e = o.call(r, i, t || "default"))) return e; throw new TypeError("@@toPrimitive must return a primitive value."); } for (var n = "string" === t ? ["toString", "valueOf"] : ["valueOf", "toString"], f = 0; f < 2; f++) if ("function" == typeof (r = i[n[f]]) && isPrimitive(e = o.call(r, i))) return e; throw new TypeError("Cannot convert object to primitive value"); }
  function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
  function objectWithPrimitive(prim) {
    return _defineProperty({}, Symbol.toPrimitive, function () {
      return prim;
    });
  }
  return {
    setters: [],
    execute: function execute() {
      // Ref: https://github.com/babel/babel/issues/16219

      // delete global.Symbol doesn't work with jest in node 6
      Object.defineProperty(global, "Symbol", {
        configurable: true,
        writable: true,
        value: undefined
      });
      require("core-js/modules/es.symbol.js");
      require("core-js/modules/es.symbol.to-primitive");
      symbol = Symbol("test"); // Use eval to not let Babel transform this `typeof`
      expect(eval('typeof symbol')).toBe("object");
      expect(_typeof(symbol)).toBe("symbol");
      expect(function () {
        var AxiosHeaders = /*#__PURE__*/function (_objectWithPrimitive) {
          "use strict";

          function AxiosHeaders() {
            _classCallCheck(this, AxiosHeaders);
          }
          return _createClass(AxiosHeaders, [{
            key: _objectWithPrimitive,
            value: function value() {
              return;
            }
          }]);
        }(objectWithPrimitive(symbol));
      }).not.toThrow();
      expect(function () {
        var AxiosHeaders = /*#__PURE__*/function (_objectWithPrimitive2) {
          "use strict";

          function AxiosHeaders() {
            _classCallCheck(this, AxiosHeaders);
          }
          return _createClass(AxiosHeaders, [{
            key: _objectWithPrimitive2,
            value: function value() {
              return;
            }
          }]);
        }(objectWithPrimitive({}));
      }).toThrow();
      return "ok";
    }
  };
});
