function _iterableToArray(r, e) {
  var t = "undefined" != typeof Symbol,
    l = "@@iterator",
    a = t && Symbol.iterator,
    o = t && r[Symbol.iterator] || r[l];
  if (Array.isArray(r) && (null == o ? !t || Object(a) === a || !""[a] : o === (t && ([].values || [][a]) || [][l]))) return r;
  if (null != o) {
    for (var n = [], i = o.call(r); !(a = i.next()).done;) n.push(e && -1 !== e.indexOf(n.length) ? void 0 : a.value);
    return n;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;