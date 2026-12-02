const sized = Array(3);
expect([...sized].map((_, i) => i)).toEqual([0, 1, 2]);

const newSized = new Array(2);
expect([0, ...newSized]).toEqual([0, undefined, undefined]);

const holey = [1, , 3];
expect(1 in [...holey]).toBe(true);

const lengthSet = [1];
lengthSet.length = 3;
expect([...lengthSet].map(() => "x")).toEqual(["x", "x", "x"]);

const deleted = [1, 2];
delete deleted[0];
expect([...deleted].map(() => "x")).toEqual(["x", "x"]);

const custom = [1, 2];
custom[Symbol.iterator] = function* () { yield "c"; };
expect([...custom]).toEqual(["c"]);
