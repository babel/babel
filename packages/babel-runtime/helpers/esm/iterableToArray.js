function _iterableToArray(r) {
  var e = "undefined" != typeof Symbol,
    t = e && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && t === (e && ([].values || [][Symbol.iterator]) || []["@@iterator"])) return r;
  if (null != t) {
    for (var a, o = [], l = t.call(r); !(a = l.next()).done;) o.push(a.value);
    return o;
  }
}
export { _iterableToArray as default };