const { default: def, named } = import.sync("./mod.js");
expect(def()).toBe("foo");
expect(named()).toBe("bar");
