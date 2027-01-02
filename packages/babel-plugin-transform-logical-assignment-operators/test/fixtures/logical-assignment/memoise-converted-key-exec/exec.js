var count = 0;
var key = {
  toString() {
    count++;
    return "p";
  },
};

var o = { p: 1 };
o[key] &&= 2;
expect(count).toBe(1);
expect(o.p).toBe(2);

o = { p: 0 };
o[key] ||= 3;
expect(count).toBe(2);
expect(o.p).toBe(3);

o = {};
o[key] ??= 4;
expect(count).toBe(3);
expect(o.p).toBe(4);

o[key] ??= 5;
expect(count).toBe(4);
expect(o.p).toBe(4);

let mutableKey = key;
o = { p: 1 };
o[mutableKey] &&= 6;
expect(count).toBe(5);
expect(o.p).toBe(6);
