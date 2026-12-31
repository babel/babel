import foo from "./foo.js";

export const sync = import.sync("./bar.js");
export const promise = import("./baz.js");
