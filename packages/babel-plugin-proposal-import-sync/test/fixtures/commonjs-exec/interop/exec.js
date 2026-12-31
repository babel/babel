const ns = import.sync("./mod.js");
expect(ns.default()).toBe("foo");
expect(ns.named()).toBe("bar");
expect(import.sync("./mod.js")).toBe(ns);
