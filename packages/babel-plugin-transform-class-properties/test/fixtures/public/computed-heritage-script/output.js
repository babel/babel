var _key, _mixin, _key2, _mixin2;
_mixin = mixin(Base);
_key = key();
// Scripts share their top-level lexical declarations, which cannot be declared
// again by another script
class A extends _mixin {
  constructor(...args) {
    super(...args);
    babelHelpers.defineProperty(this, _key, 1);
  }
}
switch (x) {
  case 1:
    _mixin2 = mixin(Base);
    _key2 = key();
    class B extends _mixin2 {
      constructor(...args) {
        super(...args);
        babelHelpers.defineProperty(this, _key2, 1);
      }
    }
}
