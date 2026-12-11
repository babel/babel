function _iterableToArray(r, t) {
  var e = "undefined" != typeof Symbol,
    o = e && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == o ? !e || Object(Symbol.iterator) === Symbol.iterator || !""[Symbol.iterator] : o === (e && ([].values || [][Symbol.iterator]) || []["@@iterator"]))) return r;
  if (null != o) {
    for (var a, l = [], i = o.call(r); !(a = i.next()).done;) l.push(t && -1 !== t.indexOf(l.length) ? void 0 : a.value);
    return l;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;