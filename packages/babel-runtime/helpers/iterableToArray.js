function _iterableToArray(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    var o = [],
      a = t.call(r);
    if (!e) {
      for (var n; !(n = a.next()).done;) o.push(n.value);
      return o;
    }
    for (var l, i = a.next;;) {
      if (l = i.call(a), Object(l) !== l) throw new TypeError("Iterator result is not an object");
      if (l.done) break;
      o.push(e.indexOf(o.length) > -1 ? void 0 : l.value);
    }
    return o;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;