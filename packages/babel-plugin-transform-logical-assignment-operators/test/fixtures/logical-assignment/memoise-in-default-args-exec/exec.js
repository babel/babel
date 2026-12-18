// A nested call to `f` from the getter must not overwrite the key of the
// outer call.
var log = [];
function f(o, k, v = o[k] ||= 10) {}
function g(o, k, { v = o[k()] ||= 10 }) {}

var inner = {
  get b() {
    return 0;
  },
  set b(x) {
    log.push("inner.b = " + x);
  },
};
var outer = {
  get a() {
    f(inner, "b");
    g(inner, () => "b", {});
    return 0;
  },
  set a(x) {
    log.push("outer.a = " + x);
  },
  set b(x) {
    log.push("outer.b = " + x);
  },
};

f(outer, "a");
g(outer, () => "a", {});
expect(log).toEqual([
  "inner.b = 10",
  "inner.b = 10",
  "outer.a = 10",
  "inner.b = 10",
  "inner.b = 10",
  "outer.a = 10",
]);
