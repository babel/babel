class A extends B {
  constructor() {
    (super());
  }
}

class C extends B {
  constructor() {
    (super(this));
  }
}
