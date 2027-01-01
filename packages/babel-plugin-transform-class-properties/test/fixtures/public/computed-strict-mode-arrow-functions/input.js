// The strict function is already compiled when the class is: the variables
// assigned in it are still read without a copy
class A extends (function () { return this; })() {
  [key()] = 1;
  [(function () { return this; })()]() {}
}
