// block-scoping renames the class, which is then compiled in the strict
// arrow function.
var A = 1;
{
  class A {
    #method() {}
    method() {}
  }
}
