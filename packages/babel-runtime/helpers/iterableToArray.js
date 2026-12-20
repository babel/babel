function _iterableToArray(r, e) {
  var t = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r;
  if (null != t) {
    for (var o, l = [], n = t.call(r); !(o = n.next()).done;) l.push(e && -1 !== e.indexOf(l.length) ? void 0 : o.value);
    return l;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;