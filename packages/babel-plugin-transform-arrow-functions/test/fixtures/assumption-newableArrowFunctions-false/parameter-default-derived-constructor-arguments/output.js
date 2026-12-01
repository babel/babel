class B {}
class C extends B {
  constructor(a, g = function (_arguments) {
    var _arrowCheckId = {};
    return function () {
      babelHelpers.newArrowCheck(this, _arrowCheckId);
      return _arguments.length;
    }.bind(_arrowCheckId);
  }(arguments)) {
    super();
    this.v = g();
  }
}
