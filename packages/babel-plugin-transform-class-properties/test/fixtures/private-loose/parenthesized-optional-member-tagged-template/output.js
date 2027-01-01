var Foo = (() => {
  "use strict";

  var _tag = /*#__PURE__*/babelHelpers.classPrivateFieldLooseKey("tag");
  function Foo() {
    babelHelpers.classCallCheck(this, Foo);
  }
  babelHelpers.createClass(Foo, null, [{
    key: "test",
    value: function test(o) {
      var _o$Foo;
      return [(o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(o, _tag)[_tag].bind(o))`x`, (o === null || o === void 0 ? void 0 : babelHelpers.classPrivateFieldLooseBase(_o$Foo = o.Foo, _tag)[_tag].bind(_o$Foo))`x`];
    }
  }]);
  Object.defineProperty(Foo, _tag, {
    writable: true,
    value: function () {
      return this;
    }
  });
  return Foo;
})();
