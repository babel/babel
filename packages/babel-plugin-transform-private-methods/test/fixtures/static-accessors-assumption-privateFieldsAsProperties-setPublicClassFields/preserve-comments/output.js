var _a = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("a");
class C {}
/* before get a */
function _get_a() {
  "use strict";

  return 42;
}
/* after get a */
/* before set a */
function _set_a(v) {
  "use strict";
}
Object.defineProperty(C, _a, {
  get: _get_a,
  set: _set_a
});
