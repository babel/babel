// The class and the private method cannot be moved into a strict arrow
// function, because of the yield expression.
function* gen() {
  class A {
    [yield] = 1;
    #method() {}
  }
}
