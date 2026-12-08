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

const forOfWritten = [1];
for (forOfWritten[3] of [1]);
expect([...forOfWritten].map(() => "x")).toEqual(["x", "x", "x", "x"]);

const forInWritten = [1];
for (forInWritten[3] in { k: 1 });
expect([...forInWritten].map(() => "x")).toEqual(["x", "x", "x", "x"]);

for (var partial = new Array(3), i = 0; i < 1; i++) partial[0] = 1;
expect([...partial].map(() => "x")).toEqual(["x", "x", "x"]);

for (var holeyInit = [, 1], j = 0; j < 1; j++);
expect([...holeyInit].map(() => "x")).toEqual(["x", "x"]);

for (let inside = new Array(2), k = 0; k < 1; k++) {
  expect([...inside].map(() => "x")).toEqual(["x", "x"]);
}

function rest(...args) {
  return [...args].map(() => "x");
}
expect(rest(1, 2)).toEqual(["x", "x"]);

function restAfter(a, ...rest) {
  return [...rest].map(() => "x");
}
expect(restAfter(1, 2, 3)).toEqual(["x", "x"]);

function restDeleted(...args) {
  delete args[0];
  return [...args].map(() => "x");
}
expect(restDeleted(1, 2)).toEqual(["x", "x"]);

function nearRest() {
  for (var len = arguments.length, near = new Array(len), key = 0; key < 1; key++) {
    near[key] = arguments[key];
  }
  return [...near].map(() => "x");
}
expect(nearRest(1, 2, 3)).toEqual(["x", "x", "x"]);
