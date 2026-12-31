const ns = import.sync("./dep.cjs", { exports: ["b", "a", "a"] });
expect(Object.keys(ns)).toEqual(["a", "b"]);
expect("c" in ns).toBe(false);
expect(Object.isFrozen(ns)).toBe(true);
expect(Object.prototype.toString.call(ns)).toBe("[object Module]");

// Live bindings
expect(ns.a).toBe(1);
import.sync("./dep.cjs").increment();
expect(ns.a).toBe(2);

// `exports` that are not statically known
const names = ["b", "a", "a"];
const filteredDynamic = import.sync("./dep.cjs", { exports: names });
expect(Object.keys(filteredDynamic)).toEqual(["a", "b"]);
expect(Object.prototype.toString.call(filteredDynamic)).toBe("[object Module]");
expect(names).toEqual(["b", "a", "a"]);

// Options without `exports` that are not statically known
const options = { with: {} };
expect(import.sync("./dep.cjs", options).c).toBe("c");

// Errors are thrown synchronously
expect(() => import.sync("./dep.cjs", { exports: ["a", "missing"] })).toThrow(
  ReferenceError,
);
const missing = ["a", "missing"];
expect(() => import.sync("./dep.cjs", { exports: missing })).toThrow(
  ReferenceError,
);
expect(() => import.sync("./dep.cjs", { exports: [1] })).toThrow(TypeError);
expect(() => import.sync("./dep.cjs", { exports: 1 })).toThrow(TypeError);

// Evaluation order
const log = [];
import.sync(
  (log.push("specifier"), "./dep.cjs"),
  (log.push("options"), {
    get exports() {
      log.push("exports");
      return ["a"];
    },
  }),
);
expect(log).toEqual(["specifier", "options", "exports"]);
