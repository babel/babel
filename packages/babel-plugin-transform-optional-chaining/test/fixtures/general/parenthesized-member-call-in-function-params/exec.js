// In a parameter default, a parenthesized chain that needs a temporary
// variable is wrapped in an arrow function together with its call, so that
// the method is still called with its object as `this`.
const log = [];
const b = {
  c(...args) {
    log.push("c");
    return [this, ...args];
  },
};
const obj = {
  get b() {
    log.push("b");
    return b;
  },
};

function f(a, r = (a.b?.c)()) {
  return r;
}

expect(f(obj)).toEqual([b]);
expect(f(obj)[0]).toBe(b);
expect(() => f({})).toThrow(TypeError);

function g(a, r = (a.b?.c)`x`) {
  return r;
}

expect(g(obj)[0]).toBe(b);

// The arguments are evaluated once, after the chain, and they can still use
// `this` and `arguments` of the function
function h(a, r = (a.b?.c)((log.push("arg"), arguments.length), this)) {
  return r;
}

log.length = 0;
const self = {};
const result = h.call(self, obj);
expect(result[0]).toBe(b);
expect(result[1]).toBe(1);
expect(result[2]).toBe(self);
expect(log).toEqual(["b", "arg", "c"]);

function i(a, r = (a.b?.c.call)(a)) {
  return r;
}

expect(i(obj)[0]).toBe(obj);
