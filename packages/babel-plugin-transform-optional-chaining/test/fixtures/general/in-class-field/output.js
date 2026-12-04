var _a, _a$b, _a$b$c, _a2;
class A {
  x = (_a = a) === null || _a === void 0 ? void 0 : _a.b;
  static y = (_a$b = a.b) === null || _a$b === void 0 || (_a$b$c = _a$b.c) === null || _a$b$c === void 0 ? void 0 : _a$b$c.call(_a$b);
  [(_a2 = a) === null || _a2 === void 0 ? void 0 : _a2.b] = 1;
  static {
    var _a3;
    this.z = (_a3 = a) === null || _a3 === void 0 ? void 0 : _a3.b;
  }
}
