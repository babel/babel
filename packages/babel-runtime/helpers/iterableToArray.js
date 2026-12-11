function _iterableToArray(r, e) {
  var t = "undefined" != typeof Symbol,
    a = t && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && a === (t && ([].values || [][Symbol.iterator]) || []["@@iterator"])) return r;
  if (null != a) {
    for (var o, i = [], l = a.call(r); !(o = l.next()).done;) i.push(e && -1 !== e.indexOf(i.length) ? void 0 : o.value);
    return i;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;