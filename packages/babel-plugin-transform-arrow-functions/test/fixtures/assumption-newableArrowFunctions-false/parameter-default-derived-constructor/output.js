var _arrowCheckId = {};
class B {}
class C extends B {
  constructor(g = function () {
    babelHelpers.newArrowCheck(this, _arrowCheckId);
    return 1;
  }.bind(_arrowCheckId)) {
    var _this;
    super();
    _this = this;
    this.v = g();
  }
}
