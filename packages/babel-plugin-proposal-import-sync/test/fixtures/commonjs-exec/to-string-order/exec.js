const log = [];
const specifier = {
  toString() {
    log.push("toString");
    return "./mod.js";
  },
};
const ns = import.sync((log.push("specifier"), specifier), (log.push("options"), undefined));
expect(log).toEqual(["specifier", "options", "toString"]);
expect(ns.default).toBe(1);
