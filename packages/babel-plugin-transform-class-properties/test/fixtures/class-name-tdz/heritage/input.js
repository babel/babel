// The heritage refers to the inner binding, which only exists in the class
var E = class E extends mixin(() => E) {
  [key()] = 1;
};

// The class name refers to the class in the class, even if the binding of the
// declaration is reassigned
class D extends mixin(() => D) {
  [key()] = 1;
}
