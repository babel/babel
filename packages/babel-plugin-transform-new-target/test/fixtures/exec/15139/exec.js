let actualTarget;

const f = function x(...{ x = new.target }) {
  actualTarget = x;
};

class C extends f {}

new C();
expect(actualTarget).toBe(C);

new f();
expect(actualTarget).toBe(f);
