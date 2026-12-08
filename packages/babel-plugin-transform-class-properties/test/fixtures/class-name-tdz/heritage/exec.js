// The heritage of a class expression can refer to its inner binding
class Base {}
var H = "outer";
let getH;
const X = class H extends ((getH = () => H), Base) {
  [String("field")] = 1;
};
expect(getH()).toBe(X);

expect(() => {
  const Y = class I extends (0, I) {
    [String("field")] = 1;
  };
}).toThrow(ReferenceError);

let getD;
class D extends ((getD = () => D), Base) {
  [String("field")] = 1;
}
const OriginalD = D;
D = null;
expect(getD()).toBe(OriginalD);
