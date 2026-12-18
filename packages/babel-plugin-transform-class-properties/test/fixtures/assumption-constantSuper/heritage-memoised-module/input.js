// The variables of a module are not global
class A extends mixin(Base) {
  [key()] = 1;
  m() { return super.m(); }
}
