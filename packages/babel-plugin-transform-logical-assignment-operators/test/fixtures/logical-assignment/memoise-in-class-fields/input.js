class C {
  key = this[k] ||= 1;
  call = this[g()] &&= 1;
  object = a.b.c ??= 1;
  #private = this[k] ||= 1;
  nested = { a: this[k] ||= 1 };
  literal = this["k"] ||= 1;
  arrow = () => this[k] ||= 1;
  static key = this[k] ||= 1;
  [this[k] ||= 1] = 1;
}
