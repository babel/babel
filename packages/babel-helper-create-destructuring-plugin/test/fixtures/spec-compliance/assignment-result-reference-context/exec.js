// The value of the assignment is not a reference: it is not deleted, nor
// called with its object as `this`
const v = [];
const o = { v, f() { return this; } };
expect(delete ([] = v)).toBe(true);
expect(delete ([] = o.v)).toBe(true);
expect(o.v).toBe(v);
expect(([] = o.f)()).not.toBe(o);
expect(([] = o.f)``).not.toBe(o);
