function _iterableToArray(r) {
  var e = "undefined" != typeof Symbol,
    t = "@@iterator",
    a = e && Symbol.iterator,
    l = e && r[Symbol.iterator] || r[t];
  if (Array.isArray(r) && (null == l ? !e || Object(a) === a || !""[a] : l === (e && ([].values || [][a]) || [][t]))) return r;
  if (null != l) {
    for (var o = [], n = l.call(r); !(a = n.next()).done;) o.push(a.value);
    return o;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;