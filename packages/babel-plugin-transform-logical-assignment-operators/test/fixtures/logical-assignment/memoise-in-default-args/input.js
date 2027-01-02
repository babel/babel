function key(o, k, a = o[k] ||= 1) {}
function call(o, a = o[g()] &&= 1) {}
function object(a, b = a.b.c ??= 1) {}
function literal(o, a = o["k"] ||= 1, b = o.k ||= 1) {}
function pattern(o, k, { a = o[k] ||= 1 }, [b = o[k] ||= 1]) {}
var arrow = (o, k, a = o[k] ||= 1) => a;
