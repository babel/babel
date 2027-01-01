// The targets support optional chaining, so only the `?.` that a partial
// application depends on is lowered and the other ones are kept.
const log = [];
const arg = v => (log.push(v), v);
const none = null;
const b = {
  f(...args) {
    return [this, ...args];
  },
};
const o = {
  a: { b },
  nil: null,
  get g() {
    log.push("g");
    return this.a;
  },
  getF() {
    return (...args) => args;
  },
};

expect(o?.a?.b.f~(?, 1)(2)).toEqual([b, 2, 1]);
expect(o?.a.b?.f~(?)(1)).toEqual([b, 1]);
expect(o?.a?.b?.f~(?)(1)).toEqual([b, 1]);
expect(o?.getF()?.call~(null, ?)(1)).toEqual([1]);
expect(o?.getF?.()~(?, 1)(2)).toEqual([2, 1]);

// A nullish link anywhere in the callee short-circuits, and the arguments
// are not evaluated
expect(none?.a?.b.f~(arg(1))).toBe(undefined);
expect(o?.nil?.b.f~(arg(1))).toBe(undefined);
expect(o.nil?.b?.f~(arg(1))).toBe(undefined);
expect(o?.missing?.()~(arg(1))).toBe(undefined);
expect(log).toEqual([]);

// A kept link still throws when it is not optional
expect(() => o?.nil.b?.f~(arg(1))).toThrow(TypeError);
expect(log).toEqual([]);

// The receiver is evaluated once
expect(o?.g?.b.f~(?)(1)).toEqual([b, 1]);
expect(log).toEqual(["g"]);
log.length = 0;

// `?.~` keeps the optional chain of its callee
expect(o?.a?.b?.f?.~(?)(1)).toEqual([b, 1]);
expect(o?.g?.b.f?.~(?)(1)).toEqual([b, 1]);
expect(o?.a.b.missing?.~(arg(2))).toBe(undefined);
expect(none?.a?.~(arg(2))).toBe(undefined);
expect(o?.nil?.f?.~(arg(2))).toBe(undefined);
expect(o?.getF()?.~(?, 1)(2)).toEqual([2, 1]);
expect(none?.getF()?.~(arg(2))).toBe(undefined);
expect(() => o?.nil.f?.~(arg(2))).toThrow(TypeError);
expect(log.filter(v => v !== "g")).toEqual([]);

// The rest of the chain short-circuits
expect(none?.a?.b.f~(?).name).toBe(undefined);
expect(none?.a?.f?.~(?)(1)).toBe(undefined);
expect(typeof o?.a?.b.f~(?).call).toBe("function");
