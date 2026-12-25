class Base {}
const ns = { Base };

class A extends Base {
  [key()] = 1;
}

class B extends mixin(Base) {
  [key()] = 1;
}

class C extends ns.Base {
  [key()] = 1;
}

class D extends Unknown {
  [key()] = 1;
}

class E extends null {
  [key()] = 1;
}
