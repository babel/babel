var _Foo;
var _x = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("x");
var _self = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("self");
var Foo = /*#__PURE__*/function () {
  "use strict";

  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  return babelHelpers.createClass(Foo, null, [{
    key: "test",
    value: function test(o, p) {
      var _ref;
      return [o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(o, _self)[_self][babelHelpers.classPrivateFieldLooseBase(p, _x)[_x]]?.x, o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(o, _self)[_self](p === null || p === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(p, _x)[_x]), o === null || o === void 0 ? void 0 : (_ref = babelHelpers.classPrivateFieldLooseBase(o, _self)[_self][p === null || p === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(p, _x)[_x]]) === null || _ref === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(_ref, _x)[_x], o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(o[babelHelpers.classPrivateFieldLooseBase(Foo, _x)[_x]], _x)[_x]];
    }
  }]);
}();
_Foo = Foo;
Object.defineProperty(Foo, _x, {
  writable: true,
  value: 1
});
Object.defineProperty(Foo, _self, {
  writable: true,
  value: _Foo
});
