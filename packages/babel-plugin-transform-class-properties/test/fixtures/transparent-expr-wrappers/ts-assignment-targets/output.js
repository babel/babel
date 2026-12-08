var _x = /*#__PURE__*/new WeakMap();
var _tag = /*#__PURE__*/new WeakMap();
class C {
  constructor() {
    babelHelpers.classPrivateFieldInitSpec(this, _x, void 0);
    babelHelpers.classPrivateFieldInitSpec(this, _tag, void 0);
  }
  m() {
    var _this$x, _this$x2;
    babelHelpers.classPrivateFieldSet2(_x, this, (_this$x = babelHelpers.classPrivateFieldGet2(_x, this), _this$x2 = _this$x++, _this$x)), _this$x2;
    babelHelpers.classPrivateFieldSet2(_x, this, 1);
    babelHelpers.classPrivateFieldSet2(_x, this, babelHelpers.classPrivateFieldGet2(_x, this) + 1);
    babelHelpers.classPrivateFieldGet2(_x, this) ?? babelHelpers.classPrivateFieldSet2(_x, this, 1);
    [babelHelpers.toSetter(babelHelpers.classPrivateFieldSet2, [_x, this])._] = [1];
    for (babelHelpers.toSetter(babelHelpers.classPrivateFieldSet2, [_x, this])._ of [1]);
    babelHelpers.classPrivateFieldGet2(_tag, this).bind(this)``;
  }
}
