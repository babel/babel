let actualTarget;

const f = function x(...{ x = new.target }) {
  actualTarget = x;
};

class C extends f {}

new C();
expect(actualTarget).toBe(C);

new f();
expect(actualTarget).toBe(f);

f();
expect(actualTarget).toBeUndefined();

let arrowTarget;

const g = function x(x) {
  arrowTarget = (() => new.target)();
};

class D extends g {}

new D();
expect(arrowTarget).toBe(D);

new g();
expect(arrowTarget).toBe(g);
