var A = (class {});
var B;
B = (class {});
var obj = { C: (class {}) };

expect(A.name).toBe("A");
expect(B.name).toBe("B");
expect(obj.C.name).toBe("C");
