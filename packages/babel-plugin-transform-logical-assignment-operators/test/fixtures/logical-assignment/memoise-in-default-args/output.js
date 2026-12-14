function key(o, k, a = (_k => o[_k = o == null ? k : babelHelpers.toPropertyKey(k)] || (o[_k] = 1))()) {}
function call(o, a = (_g => o[_g = o == null ? g() : babelHelpers.toPropertyKey(g())] && (o[_g] = 1))()) {}
function object(a, b = (_a$b => (_a$b = a.b).c ?? (_a$b.c = 1))()) {}
function literal(o, a = (_k2 => o[_k2 = "k"] || (o[_k2] = 1))(), b = o.k || (o.k = 1)) {}
function pattern(o, k, {
  a = (_k3 => o[_k3 = o == null ? k : babelHelpers.toPropertyKey(k)] || (o[_k3] = 1))()
}, [b = (_k4 => o[_k4 = o == null ? k : babelHelpers.toPropertyKey(k)] || (o[_k4] = 1))()]) {}
var arrow = (o, k, a = (_k5 => o[_k5 = o == null ? k : babelHelpers.toPropertyKey(k)] || (o[_k5] = 1))()) => a;
