var _Cl;
var _PRIVATE_STATIC_FIELD = Symbol("PRIVATE_STATIC_FIELD");
var _privateStaticFieldValue = Symbol("privateStaticFieldValue");
class Cl {
  static getValue() {
    return babelHelpers.classPrivateFieldLooseBase(Cl, _privateStaticFieldValue)[_privateStaticFieldValue];
  }
  static setValue() {
    babelHelpers.classPrivateFieldLooseBase(Cl, _privateStaticFieldValue)[_privateStaticFieldValue] = "dank";
  }
}
_Cl = Cl;
function _get_privateStaticFieldValue() {
  "use strict";

  return babelHelpers.classPrivateFieldLooseBase(_Cl, _PRIVATE_STATIC_FIELD)[_PRIVATE_STATIC_FIELD];
}
function _set_privateStaticFieldValue(newValue) {
  "use strict";

  babelHelpers.classPrivateFieldLooseBase(_Cl, _PRIVATE_STATIC_FIELD)[_PRIVATE_STATIC_FIELD] = `Updated: ${newValue}`;
}
Object.defineProperty(Cl, _privateStaticFieldValue, {
  get: _get_privateStaticFieldValue,
  set: _set_privateStaticFieldValue
});
Object.defineProperty(Cl, _PRIVATE_STATIC_FIELD, {
  writable: true,
  value: "top secret string"
});
