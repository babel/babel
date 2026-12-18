var Test = /*#__PURE__*/function (_Foo) {
  "use strict";

  function Test() {
    var _ref, _ref2;
    var _this;
    babelHelpers.classCallCheck(this, Test);
    (_ref = babelHelpers.superPropGet((babelHelpers.assertThisInitialized(_this), Test), "foo", _this, 1)) === null || _ref === void 0 || _ref.bar;
    (_ref2 = babelHelpers.superPropGet((babelHelpers.assertThisInitialized(_this), Test), "foo", _this, 3)) === null || _ref2 === void 0 || _ref2([]);
    return babelHelpers.assertThisInitialized(_this);
  }
  babelHelpers.inherits(Test, _Foo);
  return babelHelpers.createClass(Test);
}(Foo);
