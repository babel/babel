// Scripts share their top-level lexical declarations, which cannot be declared
// again by another script
class A extends mixin(Base) {
  [key()] = 1;
}

switch (x) {
  case 1:
    class B extends mixin(Base) {
      [key()] = 1;
    }
}
