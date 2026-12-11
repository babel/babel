var count = 0;
var key = {
  toString() {
    count++;
    return "p";
  },
};
var o = { p: 2 };

o[key] **= 3;
expect(count).toBe(1);
expect(o.p).toBe(8);

let mutableKey = key;
o[mutableKey] **= 2;
expect(count).toBe(2);
expect(o.p).toBe(64);

function fn(o, a = o[key] **= 0) {
  return a;
}
expect(fn(o)).toBe(1);
expect(count).toBe(3);
expect(o.p).toBe(1);
