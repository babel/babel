function _iterableToArray(r) {
  var t = "undefined" != typeof Symbol,
    e = t && r[Symbol.iterator] || r["@@iterator"];
  if (Array.isArray(r) && (null == e ? !t || Object(Symbol.iterator) === Symbol.iterator || !""[Symbol.iterator] : e === (t && ([].values || [][Symbol.iterator]) || []["@@iterator"]))) return r;
  if (null != e) {
    for (var o, a = [], l = e.call(r); !(o = l.next()).done;) a.push(o.value);
    return a;
  }
}
module.exports = _iterableToArray, module.exports.__esModule = true, module.exports["default"] = module.exports;