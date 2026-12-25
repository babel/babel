var _key, _key2;
// The heritage refers to the inner binding, which only exists in the class
var E = (_key = key(), class E extends mixin(() => E) {
  constructor(...args) {
    super(...args);
    babelHelpers.defineProperty(this, _key, 1);
  }
});

// The class name refers to the class in the class, even if the binding of the
// declaration is reassigned
_key2 = key();
class D extends mixin(() => D) {
  constructor(...args) {
    super(...args);
    babelHelpers.defineProperty(this, _key2, 1);
  }
}
