var key = {
  toString() {
    throw new Error("property key converted");
  },
};
function rhs() {
  throw new Error("right-hand side evaluated");
}

var base = null;
expect(() => {
  base[key] &&= rhs();
}).toThrow(TypeError);
expect(() => {
  base[key] ||= rhs();
}).toThrow(TypeError);
expect(() => {
  base[key] ??= rhs();
}).toThrow(TypeError);

function getBase() {
  return undefined;
}
expect(() => {
  getBase()[key] &&= rhs();
}).toThrow(TypeError);
expect(() => {
  getBase()[key] ||= rhs();
}).toThrow(TypeError);
expect(() => {
  getBase()[key] ??= rhs();
}).toThrow(TypeError);
