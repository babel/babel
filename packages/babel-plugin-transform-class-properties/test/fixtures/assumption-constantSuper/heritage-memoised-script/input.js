// The other scripts can reassign the global variable of the heritage, so the
// methods read a copy of it
class A extends mixin(Base) {
  [key()] = 1;
  m() { return super.m(); }
}

// The variable of a function is not global
function f() {
  class B extends mixin(Base) {
    [key()] = 1;
    m() { return super.m(); }
  }
}

// The variable of a top-level block is global too
{
  class C extends mixin(Base) {
    [key()] = 1;
    m() { return super.m(); }
  }
}
