import _typeof from "./typeof.js";
import _Symbol$metadata from "core-js-pure/features/symbol/metadata.js";
import _Symbol$for from "core-js-pure/features/symbol/for.js";
import _Object$defineProperty from "core-js-pure/features/object/define-property.js";
import _Object$create from "core-js-pure/features/object/create.js";
import _concatInstanceProperty from "core-js-pure/features/instance/concat.js";
import _Object$getOwnPropertyDescriptor from "core-js-pure/features/object/get-own-property-descriptor.js";
import _bindInstanceProperty from "core-js-pure/features/instance/bind.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _unshiftInstanceProperty from "core-js-pure/features/instance/unshift.js";
import _spliceInstanceProperty from "core-js-pure/features/instance/splice.js";
import checkInRHS from "./checkInRHS.js";
import setFunctionName from "./setFunctionName.js";
import toPropertyKey from "./toPropertyKey.js";
function applyDecs2311(n, o, i, a, c, u) {
  var s,
    f,
    l,
    p,
    d,
    m,
    h,
    v = _Symbol$metadata || _Symbol$for("Symbol.metadata"),
    g = _Object$defineProperty,
    y = _Object$create,
    b = [y(null), y(null)],
    w = o.length;
  function D(e, t, r) {
    return function (o, i) {
      t && (i = o, o = n);
      for (var a = 0; a < e.length; a++) i = e[a].apply(o, r ? [i] : []);
      return r ? i : o;
    };
  }
  function j(e, t, r, n) {
    if ("function" != typeof e && (n || void 0 !== e)) throw new TypeError(t + " must " + (r || "be") + " a function" + (n ? "" : " or undefined"));
    return e;
  }
  function applyDec(e, r, o, i, a, c, u, l, p, d, m) {
    var _context, _context3;
    function h(e) {
      if (!m(e)) throw new TypeError("Attempted to access private element on non-instance");
    }
    var v = _concatInstanceProperty(_context = []).call(_context, r[0]),
      y = r[3],
      w = !u,
      E = 1 === a,
      O = 3 === a,
      S = 4 === a,
      T = 2 === a;
    function z(e, t, r) {
      return function (o, i) {
        return t && (i = o, o = n), r && r(o), A[e].call(o, i);
      };
    }
    if (!w) {
      var A = {},
        I = [],
        P = O ? "get" : S || E ? "set" : "value";
      if (p ? (d || E ? A = {
        get: setFunctionName(function () {
          return y(this);
        }, i, "get"),
        set: function set(e) {
          r[4](this, e);
        }
      } : A[P] = y, d || setFunctionName(A[P], i, T ? "" : P)) : d || (A = _Object$getOwnPropertyDescriptor(e, i)), !d && !p) {
        if ((f = b[+l][i]) && 7 !== (f ^ a)) throw Error("Decorating two elements with the same name (" + A[P].name + ") is not supported yet");
        b[+l][i] = a < 3 ? 1 : a;
      }
    }
    for (var k = e, x = v.length - 1; x >= 0; x -= o ? 2 : 1) {
      var _context2;
      var F = j(v[x], "A decorator", "be", !0),
        H = o ? v[x - 1] : void 0,
        K = {},
        N = {
          kind: ["field", "accessor", "method", "getter", "setter", "class"][a],
          name: i,
          metadata: s,
          addInitializer: _bindInstanceProperty(_context2 = function _context2(e, t) {
            if (e.v) throw new TypeError("attempted to call addInitializer after decoration was finished");
            j(t, "An initializer", "be", !0), _pushInstanceProperty(c).call(c, t);
          }).call(_context2, null, K)
        };
      if (w) f = F.call(H, k, N), K.v = 1, j(f, "class decorators", "return") && (k = f);else if (N["static"] = l, N["private"] = p, f = N.access = {
        has: p ? _bindInstanceProperty(m).call(m) : function (e) {
          return i in e;
        }
      }, S || (f.get = p ? T ? function (e) {
        return h(e), A.value;
      } : z("get", 0, h) : function (e) {
        return e[i];
      }), T || O || (f.set = p ? z("set", 0, h) : function (e, t) {
        e[i] = t;
      }), k = F.call(H, E ? {
        get: A.get,
        set: A.set
      } : A[P], N), K.v = 1, E) {
        if ("object" == _typeof(k) && k) (f = j(k.get, "accessor.get")) && (A.get = f), (f = j(k.set, "accessor.set")) && (A.set = f), (f = j(k.init, "accessor.init")) && _unshiftInstanceProperty(I).call(I, f);else if (void 0 !== k) throw new TypeError("accessor decorators must return an object with get, set, or init properties or undefined");
      } else j(k, (d ? "field" : "method") + " decorators", "return") && (d ? _unshiftInstanceProperty(I).call(I, k) : A[P] = k);
    }
    return a < 2 && _pushInstanceProperty(u).call(u, D(I, l, 1), D(c, l, 0)), d || w || (p ? E ? _spliceInstanceProperty(u).call(u, -1, 0, z("get", l), z("set", l)) : _pushInstanceProperty(u).call(u, T ? A[P] : _bindInstanceProperty(_context3 = j.call).call(_context3, A[P])) : g(e, i, A)), k;
  }
  function E(e) {
    return g(e, v, {
      configurable: !0,
      enumerable: !0,
      value: s
    });
  }
  return void 0 !== u && (s = u[v]), s = y(null == s ? null : s), d = [], m = function m(e) {
    e && _pushInstanceProperty(d).call(d, D(e));
  }, h = function h(t, o) {
    for (var a = 0; a < i.length; a++) {
      var u = i[a],
        s = u[1],
        f = 7 & s;
      if ((8 & s) == t && !f == o) {
        var m = u[2],
          h = !!u[3],
          v = 16 & s;
        applyDec(t ? n : n.prototype, u, v, h ? "#" + m : toPropertyKey(m), f, f < 2 ? [] : t ? p = p || [] : l = l || [], d, !!t, h, o, t && h ? function (t) {
          return checkInRHS(t) === n;
        } : c);
      }
    }
  }, h(8, 0), h(0, 0), h(8, 1), h(0, 1), m(l), m(p), f = d, w || E(n), {
    e: f,
    get c() {
      var e = [];
      return w && [E(n = applyDec(n, [o], a, n.name, 5, e)), D(e, 1)];
    }
  };
}
export { applyDecs2311 as default };