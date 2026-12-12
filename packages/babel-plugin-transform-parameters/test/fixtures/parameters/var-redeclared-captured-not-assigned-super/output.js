class B extends A {
  m(x) {
    let y = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : babelHelpers.setFunctionName(function () {
      return x;
    }, "y");
    return [y(), x, super.m()];
  }
}
