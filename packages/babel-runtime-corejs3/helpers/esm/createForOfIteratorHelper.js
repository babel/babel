import _Symbol from "core-js-pure/features/symbol/index.js";
import _getIteratorMethod from "core-js-pure/features/get-iterator-method.js";
import _Array$isArray from "core-js-pure/features/array/is-array.js";
import unsupportedIterableToArray from "./unsupportedIterableToArray.js";
function _createForOfIteratorHelper(t, e) {
  var _n = "undefined" != typeof _Symbol && _getIteratorMethod(t) || t["@@iterator"];
  if (!_n) {
    if (_Array$isArray(t) || (_n = unsupportedIterableToArray(t)) || e && t && "number" == typeof t.length) {
      _n && (t = _n);
      var o = 0,
        F = function F() {};
      return {
        s: F,
        n: function n() {
          return o >= t.length ? {
            done: !0
          } : {
            done: !1,
            value: t[o++]
          };
        },
        e: function e(r) {
          throw r;
        },
        f: F
      };
    }
    throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
  }
  var a,
    i,
    l = !0;
  return {
    s: function s() {
      _n = _n.call(t);
    },
    n: function n() {
      l = !0;
      var r = _n.next();
      return r.done ? {
        done: !0
      } : {
        value: r.value,
        done: l = !1
      };
    },
    e: function e(r) {
      a = !0, i = r;
    },
    f: function f() {
      try {
        if (!l) {
          var r = _n["return"];
          if (null != r) {
            var t = function () {}.call.call(r, _n);
            if (Object(t) !== t) throw TypeError("iterator result is not an object");
          }
        }
      } finally {
        if (a) throw i;
      }
    }
  };
}
export { _createForOfIteratorHelper as default };