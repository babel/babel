function test(foo, bar) {
  var _foo$bar$bar, _foo$bar$baz$bar, _foo$bar$baz;
  (_foo$bar$bar = foo.bar[bar]) === null || _foo$bar$bar === void 0 || _foo$bar$bar.call(foo.bar);
  (_foo$bar$baz$bar = (_foo$bar$baz = foo.bar().baz)[bar]) === null || _foo$bar$baz$bar === void 0 || _foo$bar$baz$bar.call(_foo$bar$baz);
}
