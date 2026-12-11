const toPropertyKey = HELPER_TO_PROPERTY_KEY;
const sym = Symbol();

expect(toPropertyKey(1)).toBe("1");
expect(toPropertyKey(null)).toBe("null");
expect(toPropertyKey(sym)).toBe(sym);
expect(toPropertyKey({ toString: () => "a", valueOf: () => "b" })).toBe("a");
expect(toPropertyKey({ toString: () => ({}), valueOf: () => 2 })).toBe("2");
expect(toPropertyKey({ toString: null, valueOf: () => 3 })).toBe("3");
expect(toPropertyKey({ toString: () => sym })).toBe(sym);
expect(() => toPropertyKey({ toString: () => ({}), valueOf: () => ({}) })).toThrow(
  TypeError,
);
expect(() => toPropertyKey(Object.create(null))).toThrow(TypeError);

// @@toPrimitive
const hints = [];
const hook = hint => {
  hints.push(hint);
  return "hook";
};
expect(toPropertyKey({ [Symbol.toPrimitive]: hook })).toBe("hook");
expect(toPropertyKey({ [Symbol.toPrimitive]: () => null })).toBe("null");
expect(toPropertyKey({ [Symbol.toPrimitive]: () => sym })).toBe(sym);
expect(toPropertyKey({ [Symbol.toPrimitive]: null, toString: () => "a" })).toBe(
  "a",
);
expect(() => toPropertyKey({ [Symbol.toPrimitive]: () => ({}) })).toThrow(
  TypeError,
);
expect(() => toPropertyKey({ [Symbol.toPrimitive]: () => () => {} })).toThrow(
  TypeError,
);
expect(() =>
  toPropertyKey({ [Symbol.toPrimitive]: { call: () => "a" } }),
).toThrow(TypeError);

// Functions are objects
function fn() {}
fn.toString = () => "s";
fn.valueOf = () => "v";
expect(toPropertyKey(fn)).toBe("s");
fn[Symbol.toPrimitive] = hook;
expect(toPropertyKey(fn)).toBe("hook");
expect(hints).toEqual(["string", "string"]);

// The methods are read once, and called without reading their properties
const reads = [];
const observed = new Proxy(
  {
    toString: new Proxy(() => "a", {
      get(target, key, receiver) {
        reads.push("toString." + String(key));
        return Reflect.get(target, key, receiver);
      },
    }),
  },
  {
    get(target, key, receiver) {
      reads.push(key);
      return Reflect.get(target, key, receiver);
    },
  },
);
expect(toPropertyKey(observed)).toBe("a");
expect(reads).toEqual([Symbol.toPrimitive, "toString"]);
