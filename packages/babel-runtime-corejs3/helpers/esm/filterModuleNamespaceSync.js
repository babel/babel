import _createForOfIteratorHelper from "./createForOfIteratorHelper.js";
import _pushInstanceProperty from "core-js-pure/features/instance/push.js";
import _sortInstanceProperty from "core-js-pure/features/instance/sort.js";
import createModuleNsFilter from "./createModuleNsFilter.js";
function _filterModuleNamespaceSync(t) {
  var e,
    o = t(function (r) {
      if (Object(r) === r) {
        var t = r.exports;
        if (void 0 !== t) {
          if (Object(t) !== t) throw new TypeError("import.sync()'s `exports` must be an object");
          var _iterator = _createForOfIteratorHelper((e = [], t)),
            _step;
          try {
            for (_iterator.s(); !(_step = _iterator.n()).done;) {
              var o = _step.value;
              if ("string" != typeof o) throw new TypeError("import.sync()'s `exports` must be strings");
              _pushInstanceProperty(e).call(e, o);
            }
          } catch (err) {
            _iterator.e(err);
          } finally {
            _iterator.f();
          }
        }
      }
      return r;
    });
  return e ? createModuleNsFilter(_sortInstanceProperty(e).call(e))(o) : o;
}
export { _filterModuleNamespaceSync as default };