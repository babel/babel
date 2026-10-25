var _Foo;
let Foo = /*#__PURE__*/function () {
  "use strict";

  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  return babelHelpers.createClass(Foo, null, [{
    key: "test",
    value: function test(o, p) {
      var _ref;
      return [o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o, _self)._[babelHelpers.assertClassBrand(Foo, p, _x)._]?.x, o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o, _self)._.call(o, p === null || p === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, p, _x)._), o === null || o === void 0 ? void 0 : (_ref = babelHelpers.assertClassBrand(Foo, o, _self)._[p === null || p === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, p, _x)._]) === null || _ref === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, _ref, _x)._, o === null || o === void 0 ? void 0 : babelHelpers.assertClassBrand(Foo, o[_x._], _x)._];
    }
  }]);
}();
_Foo = Foo;
var _x = {
  _: 1
};
var _self = {
  _: _Foo
};
