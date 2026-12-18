var _excluded = ["a"];
// transform-for-of moves these patterns into the loop body before they are
// lowered
var _iterator = babelHelpers.createForOfIteratorHelper(b),
  _step;
try {
  for (_iterator.s(); !(_step = _iterator.n()).done;) {
    var a = babelHelpers.slicedToArray(_step.value, 1)[0];
    a;
  }
} catch (err) {
  _iterator.e(err);
} finally {
  _iterator.f();
}
var _iterator2 = babelHelpers.createForOfIteratorHelper(b),
  _step2;
try {
  for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
    var _a = _step2.value.a;
    _a;
  }
} catch (err) {
  _iterator2.e(err);
} finally {
  _iterator2.f();
}
var _iterator3 = babelHelpers.createForOfIteratorHelper(b),
  _step3;
try {
  for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
    a = babelHelpers.slicedToArray(_step3.value, 1)[0];
  }
} catch (err) {
  _iterator3.e(err);
} finally {
  _iterator3.f();
}
var _iterator4 = babelHelpers.createForOfIteratorHelper(b),
  _step4;
try {
  for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
    var _step4$value = _step4.value,
      _a2 = _step4$value.a,
      r = babelHelpers.objectWithoutProperties(_step4$value, _excluded);
    _a2;
  }
} catch (err) {
  _iterator4.e(err);
} finally {
  _iterator4.f();
}
