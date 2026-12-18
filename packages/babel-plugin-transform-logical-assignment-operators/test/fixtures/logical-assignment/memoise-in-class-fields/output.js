var _k5, _k6;
class C {
  key = (_k => this[_k = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k] = 1))();
  call = (_g => this[_g = this == null ? g() : babelHelpers.toPropertyKey(g())] && (this[_g] = 1))();
  object = (_a$b => (_a$b = a.b).c ?? (_a$b.c = 1))();
  #private = (_k2 => this[_k2 = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k2] = 1))();
  nested = {
    a: (_k3 => this[_k3 = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k3] = 1))()
  };
  literal = this["k"] || (this["k"] = 1);
  arrow = () => {
    var _k4;
    return this[_k4 = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k4] = 1);
  };
  static key = this[_k5 = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k5] = 1);
  [this[_k6 = this == null ? k : babelHelpers.toPropertyKey(k)] || (this[_k6] = 1)] = 1;
}
