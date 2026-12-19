var memo, heritage, earlier, later;

var A = (memo = "a", class {
  [memo]() {}
});
expect(Object.getOwnPropertyNames(A.prototype)).toEqual(["constructor", "a"]);

var B = class extends (heritage = "b", Object) {
  [heritage]() {}
};
expect(Object.getOwnPropertyNames(B.prototype)).toEqual(["constructor", "b"]);

var C = class {
  [(earlier = "c", "key")]() {}
  [earlier]() {}
};
expect(Object.getOwnPropertyNames(C.prototype)).toEqual([
  "constructor",
  "key",
  "c",
]);

var D = class {
  [later]() {}
  [(later = "d", "key")]() {}
};
expect(Object.getOwnPropertyNames(D.prototype)).toEqual([
  "constructor",
  "undefined",
  "key",
]);
